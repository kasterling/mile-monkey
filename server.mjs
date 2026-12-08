import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MileMonkeyStore, computeKpis, getPublicFeed } from './server/store.mjs';
import { US_HUBS, buildTripPlan, estimateHighwayRoute, parseDispatchText, resolveCity } from './server/routing.mjs';
import { getAiStatus, runKpiCoach, runTripStrategist, runVlogWriter } from './server/ai.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const LEAFLET_DIST_DIR = path.join(__dirname, 'node_modules', 'leaflet', 'dist');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const OWNER_PASSCODE = (process.env.OWNER_PASSCODE || '').trim();
const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(OWNER_PASSCODE || 'mile-monkey-local-secret').digest('hex');
const COOKIE_NAME = 'mm_owner';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

const store = new MileMonkeyStore(DATA_DIR);
await store.init();

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function makeOwnerToken() {
  return crypto.createHmac('sha256', SESSION_SECRET).update(`mm:${OWNER_PASSCODE}`).digest('hex');
}

function isOwnerAuthenticated(req) {
  if (!OWNER_PASSCODE) return true;
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  if (!token) return false;
  const expected = makeOwnerToken();
  try {
    return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
  } catch {
    return false;
  }
}

async function readJsonBody(req, maxBytes = 512 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

async function serveFile(res, baseDir, relPath, cacheControl = 'public, max-age=300') {
  const safePath = path.resolve(baseDir, relPath.replace(/^\/+/, ''));
  if (!safePath.startsWith(path.resolve(baseDir))) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }
  try {
    const data = await fs.readFile(safePath);
    const ext = path.extname(safePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
}

function requireOwner(req, res) {
  if (!isOwnerAuthenticated(req)) {
    sendJson(res, 401, { error: 'Owner passcode required' });
    return false;
  }
  return true;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const method = req.method || 'GET';

  try {
    // Health check
    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        service: 'mile-monkey',
        ai: getAiStatus(),
        passcodeProtected: Boolean(OWNER_PASSCODE),
        timestamp: new Date().toISOString(),
      });
    }

    // Auth status & login/logout
    if (method === 'GET' && pathname === '/api/auth/status') {
      return sendJson(res, 200, {
        passcodeRequired: Boolean(OWNER_PASSCODE),
        authenticated: isOwnerAuthenticated(req),
        ai: getAiStatus(),
      });
    }

    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      const passcode = String(body.passcode || '').trim();
      if (!OWNER_PASSCODE || passcode === OWNER_PASSCODE) {
        const cookie = `${COOKIE_NAME}=${encodeURIComponent(makeOwnerToken())}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`;
        return sendJson(res, 200, { ok: true, authenticated: true }, { 'Set-Cookie': cookie });
      }
      return sendJson(res, 403, { ok: false, error: 'Incorrect owner passcode' });
    }

    if (method === 'POST' && pathname === '/api/auth/logout') {
      const cookie = `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
      return sendJson(res, 200, { ok: true, authenticated: !OWNER_PASSCODE }, { 'Set-Cookie': cookie });
    }

    // Public hubs directory (for autocomplete & map terminals)
    if (method === 'GET' && pathname === '/api/hubs') {
      return sendJson(res, 200, { hubs: US_HUBS });
    }

    // Public Family & Friends Feed (financials stripped)
    if (method === 'GET' && pathname === '/api/public/feed') {
      return sendJson(res, 200, getPublicFeed(store.getState()));
    }

    // Public Vlog Reaction
    const reactMatch = pathname.match(/^\/api\/public\/vlogs\/([^/]+)\/react$/);
    if (method === 'POST' && reactMatch) {
      const vlogId = decodeURIComponent(reactMatch[1]);
      const body = await readJsonBody(req);
      const key = String(body.reaction || 'heart');
      if (!['heart', 'truck', 'coffee', 'wave'].includes(key)) {
        return sendJson(res, 400, { error: 'Invalid reaction type' });
      }
      let updatedPost = null;
      await store.update((next) => {
        const post = next.vlogPosts.find((v) => v.id === vlogId);
        if (!post) return;
        post.reactions = post.reactions || { heart: 0, truck: 0, coffee: 0, wave: 0 };
        post.reactions[key] = Number(post.reactions[key] || 0) + 1;
        updatedPost = post;
      });
      if (!updatedPost) return sendJson(res, 404, { error: 'Vlog post not found' });
      return sendJson(res, 200, { ok: true, reactions: updatedPost.reactions });
    }

    // Public Guestbook Comment
    const commentMatch = pathname.match(/^\/api\/public\/vlogs\/([^/]+)\/comments$/);
    if (method === 'POST' && commentMatch) {
      const vlogId = decodeURIComponent(commentMatch[1]);
      const body = await readJsonBody(req);
      const author = String(body.author || '').trim().slice(0, 60);
      const text = String(body.text || '').trim().slice(0, 500);
      if (!author || !text) {
        return sendJson(res, 400, { error: 'Author name and note are required' });
      }
      let added = null;
      await store.update((next) => {
        const post = next.vlogPosts.find((v) => v.id === vlogId);
        if (!post) return;
        post.comments = Array.isArray(post.comments) ? post.comments : [];
        added = {
          id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          author,
          text,
          createdAt: new Date().toISOString(),
        };
        post.comments.push(added);
      });
      if (!added) return sendJson(res, 404, { error: 'Vlog post not found' });
      return sendJson(res, 201, { ok: true, comment: added });
    }

    // Owner State & KPIs
    if (method === 'GET' && pathname === '/api/owner/state') {
      if (!requireOwner(req, res)) return;
      const state = store.getState();
      return sendJson(res, 200, {
        ...state,
        kpis: computeKpis(state),
        ai: getAiStatus(),
      });
    }

    // Update Business Profile
    if (method === 'PUT' && pathname === '/api/owner/profile') {
      if (!requireOwner(req, res)) return;
      const body = await readJsonBody(req);
      const nextState = await store.update((next) => {
        const p = next.businessProfile;
        if (body.companyName !== undefined) p.companyName = String(body.companyName).trim().slice(0, 80) || p.companyName;
        if (body.truckName !== undefined) p.truckName = String(body.truckName).trim().slice(0, 80) || p.truckName;
        if (body.homeTerminal !== undefined) p.homeTerminal = String(body.homeTerminal).trim().slice(0, 60) || p.homeTerminal;
        if (body.familyBannerNote !== undefined) p.familyBannerNote = String(body.familyBannerNote).trim().slice(0, 260);
        if (Number.isFinite(Number(body.ownerSplitPct))) p.ownerSplitPct = Math.min(95, Math.max(50, Number(body.ownerSplitPct)));
        if (Number.isFinite(Number(body.weeklyFixedCost))) p.weeklyFixedCost = Math.max(0, Number(body.weeklyFixedCost));
        if (Number.isFinite(Number(body.targetMpg))) p.targetMpg = Math.min(12, Math.max(5, Number(body.targetMpg)));
        if (Number.isFinite(Number(body.targetDeadheadPct))) p.targetDeadheadPct = Math.min(35, Math.max(1, Number(body.targetDeadheadPct)));
        if (Number.isFinite(Number(body.taxReservePct))) p.taxReservePct = Math.min(45, Math.max(0, Number(body.taxReservePct)));
      });
      return sendJson(res, 200, { ok: true, businessProfile: nextState.businessProfile, kpis: computeKpis(nextState) });
    }

    // Log a new Load
    if (method === 'POST' && pathname === '/api/owner/loads') {
      if (!requireOwner(req, res)) return;
      const body = await readJsonBody(req);
      const origin = String(body.origin || '').trim();
      const destination = String(body.destination || '').trim();
      if (!origin || !destination) {
        return sendJson(res, 400, { error: 'Origin and destination are required' });
      }
      const route = estimateHighwayRoute(origin, destination, body.loadedMiles);
      const loadedMiles = Math.max(1, Math.round(Number(body.loadedMiles || route.estimatedMiles)));
      const deadheadMiles = Math.max(0, Math.round(Number(body.deadheadMiles || 0)));
      const newLoad = {
        id: `ld-${Date.now()}`,
        weekLabel: String(body.weekLabel || 'W5').trim(),
        date: String(body.date || new Date().toISOString().slice(0, 10)),
        origin: route.origin.name,
        destination: route.dest.name,
        loadedMiles,
        deadheadMiles,
        grossLinehaul: Math.max(0, Number(body.grossLinehaul || 0)),
        fuelSurcharge: Math.max(0, Number(body.fuelSurcharge || 0)),
        accessorials: Math.max(0, Number(body.accessorials || 0)),
        tractorFuelCost: Math.max(0, Number(body.tractorFuelCost || 0)),
        reeferFuelCost: Math.max(0, Number(body.reeferFuelCost || 0)),
        tollsAndScales: Math.max(0, Number(body.tollsAndScales || 0)),
        mpg: Math.min(12, Math.max(4, Number(body.mpg || 8.5))),
        commodity: String(body.commodity || 'Refrigerated Freight').trim(),
        reeferTempF: Number(body.reeferTempF ?? 34),
        status: body.status === 'In Transit' ? 'In Transit' : 'Completed',
        onTime: body.onTime !== false,
        notes: String(body.notes || '').trim(),
        waypoints: route.waypoints,
        statesCrossed: route.statesCrossed,
      };
      const nextState = await store.update((next) => {
        next.loads.push(newLoad);
        for (const st of route.statesCrossed) {
          if (st.length === 2 && !next.statesVisited.includes(st)) {
            next.statesVisited.push(st);
          }
        }
        next.statesVisited.sort();
      });
      return sendJson(res, 201, { ok: true, load: newLoad, kpis: computeKpis(nextState) });
    }

    // Delete a Load
    const delLoadMatch = pathname.match(/^\/api\/owner\/loads\/([^/]+)$/);
    if (method === 'DELETE' && delLoadMatch) {
      if (!requireOwner(req, res)) return;
      const loadId = decodeURIComponent(delLoadMatch[1]);
      let removed = false;
      const nextState = await store.update((next) => {
        const before = next.loads.length;
        next.loads = next.loads.filter((l) => l.id !== loadId);
        removed = next.loads.length !== before;
      });
      if (!removed) return sendJson(res, 404, { error: 'Load not found' });
      return sendJson(res, 200, { ok: true, kpis: computeKpis(nextState) });
    }

    // Update Live Rig Location Check-In
    if (method === 'PUT' && pathname === '/api/owner/location') {
      if (!requireOwner(req, res)) return;
      const body = await readJsonBody(req);
      const cityResolved = body.cityState ? resolveCity(body.cityState) : null;
      const lat = Number.isFinite(Number(body.lat)) ? Number(body.lat) : cityResolved?.lat;
      const lng = Number.isFinite(Number(body.lng)) ? Number(body.lng) : cityResolved?.lng;

      const nextState = await store.update((next) => {
        const ls = next.liveStatus;
        if (body.statusBadge) ls.statusBadge = String(body.statusBadge).trim().slice(0, 40);
        if (body.cityState) ls.cityState = cityResolved ? cityResolved.name : String(body.cityState).trim().slice(0, 60);
        if (Number.isFinite(lat)) ls.lat = lat;
        if (Number.isFinite(lng)) ls.lng = lng;
        if (body.highway !== undefined) ls.highway = String(body.highway).trim().slice(0, 60);
        if (body.heading !== undefined) ls.heading = String(body.heading).trim().slice(0, 90);
        if (body.cargo !== undefined) ls.cargo = String(body.cargo).trim().slice(0, 90);
        if (Number.isFinite(Number(body.reeferTempF))) ls.reeferTempF = Number(body.reeferTempF);
        if (body.etaText !== undefined) ls.etaText = String(body.etaText).trim().slice(0, 60);
        if (body.mood !== undefined) ls.mood = String(body.mood).trim().slice(0, 120);
        if (body.familyBannerNote !== undefined) {
          next.businessProfile.familyBannerNote = String(body.familyBannerNote).trim().slice(0, 260);
        }
        ls.updatedAt = new Date().toISOString();
        if (cityResolved?.state && cityResolved.state.length === 2 && !next.statesVisited.includes(cityResolved.state)) {
          next.statesVisited.push(cityResolved.state);
          next.statesVisited.sort();
        }
      });
      return sendJson(res, 200, { ok: true, liveStatus: nextState.liveStatus, statesVisited: nextState.statesVisited });
    }

    // Create Vlog / Blog Post
    if (method === 'POST' && pathname === '/api/owner/vlogs') {
      if (!requireOwner(req, res)) return;
      const body = await readJsonBody(req);
      const title = String(body.title || '').trim();
      const postBody = String(body.body || '').trim();
      if (!title || !postBody) {
        return sendJson(res, 400, { error: 'Title and story content are required' });
      }
      const loc = resolveCity(body.locationName) || resolveCity('Flagstaff, AZ');
      const newPost = {
        id: `vlog-${Date.now()}`,
        title,
        summary: String(body.summary || postBody.split('\n')[0]).trim().slice(0, 180),
        body: postBody,
        vlogHook: String(body.vlogHook || '').trim(),
        locationName: body.locationName ? String(body.locationName).trim() : loc.name,
        highway: String(body.highway || loc.highway || 'Interstate').trim(),
        lat: Number.isFinite(Number(body.lat)) ? Number(body.lat) : loc.lat,
        lng: Number.isFinite(Number(body.lng)) ? Number(body.lng) : loc.lng,
        date: String(body.date || new Date().toISOString().slice(0, 10)),
        cargoSnapshot: String(body.cargoSnapshot || 'Prime Reefer Freight').trim(),
        soundtrack: String(body.soundtrack || 'Road Trip Acoustic').trim(),
        tags: Array.isArray(body.tags) && body.tags.length ? body.tags.slice(0, 4) : ['Scenic'],
        imageUrl: String(body.imageUrl || '/images/actual_truck.jpg').trim(),
        videoUrl: String(body.videoUrl || '').trim(),
        featured: Boolean(body.featured),
        reactions: { heart: 1, truck: 1, coffee: 0, wave: 1 },
        comments: [],
      };

      await store.update((next) => {
        if (newPost.featured) {
          for (const p of next.vlogPosts) p.featured = false;
        }
        next.vlogPosts.unshift(newPost);
      });
      return sendJson(res, 201, { ok: true, vlogPost: newPost });
    }

    // Delete Vlog Post
    const delVlogMatch = pathname.match(/^\/api\/owner\/vlogs\/([^/]+)$/);
    if (method === 'DELETE' && delVlogMatch) {
      if (!requireOwner(req, res)) return;
      const vlogId = decodeURIComponent(delVlogMatch[1]);
      let removed = false;
      await store.update((next) => {
        const before = next.vlogPosts.length;
        next.vlogPosts = next.vlogPosts.filter((v) => v.id !== vlogId);
        removed = next.vlogPosts.length !== before;
      });
      if (!removed) return sendJson(res, 404, { error: 'Vlog post not found' });
      return sendJson(res, 200, { ok: true });
    }

    // Trip Planner: Parse dispatch offer text
    if (method === 'POST' && pathname === '/api/planner/parse') {
      if (!requireOwner(req, res)) return;
      const body = await readJsonBody(req);
      const parsed = parseDispatchText(body.rawText || '');
      return sendJson(res, 200, { ok: true, parsed });
    }

    // Trip Planner: Calculate HOS & Reefer Profitability
    if (method === 'POST' && pathname === '/api/planner/calculate') {
      if (!requireOwner(req, res)) return;
      const body = await readJsonBody(req);
      const profile = store.getState().businessProfile;
      const plan = buildTripPlan(body, profile);
      return sendJson(res, 200, { ok: true, plan });
    }

    // Save Trip Plan
    if (method === 'POST' && pathname === '/api/owner/plans') {
      if (!requireOwner(req, res)) return;
      const body = await readJsonBody(req);
      if (!body.plan) return sendJson(res, 400, { error: 'Missing plan object' });
      const saved = {
        id: `plan-${Date.now()}`,
        name: String(
          body.name || `${body.plan.inputs?.origin?.split(',')[0] || 'Origin'} -> ${body.plan.inputs?.destination?.split(',')[0] || 'Dest'}`
        ).trim(),
        createdAt: new Date().toISOString(),
        plan: body.plan,
      };
      await store.update((next) => {
        next.savedPlans.unshift(saved);
        next.savedPlans = next.savedPlans.slice(0, 20);
      });
      return sendJson(res, 201, { ok: true, savedPlan: saved });
    }

    const delPlanMatch = pathname.match(/^\/api\/owner\/plans\/([^/]+)$/);
    if (method === 'DELETE' && delPlanMatch) {
      if (!requireOwner(req, res)) return;
      const planId = decodeURIComponent(delPlanMatch[1]);
      await store.update((next) => {
        next.savedPlans = next.savedPlans.filter((p) => p.id !== planId);
      });
      return sendJson(res, 200, { ok: true });
    }

    // AI Endpoints
    if (method === 'POST' && pathname === '/api/ai/kpi-coach') {
      if (!requireOwner(req, res)) return;
      const body = await readJsonBody(req);
      const state = store.getState();
      const kpis = computeKpis(state);
      const result = await runKpiCoach({ question: body.question || '', state, kpis });
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (method === 'POST' && pathname === '/api/ai/trip-strategist') {
      if (!requireOwner(req, res)) return;
      const body = await readJsonBody(req);
      const profile = store.getState().businessProfile;
      const plan = body.plan || buildTripPlan(body.params || {}, profile);
      const result = await runTripStrategist({
        rawOffer: body.rawOffer || '',
        plan,
        businessProfile: profile,
      });
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (method === 'POST' && pathname === '/api/ai/vlog-writer') {
      if (!requireOwner(req, res)) return;
      const body = await readJsonBody(req);
      const result = await runVlogWriter(body);
      return sendJson(res, 200, { ok: true, ...result });
    }

    // Static assets: vendored Leaflet
    if (method === 'GET' && pathname.startsWith('/vendor/leaflet/')) {
      const rel = pathname.slice('/vendor/leaflet/'.length);
      return serveFile(res, LEAFLET_DIST_DIR, rel, 'public, max-age=86400');
    }

    // SPA routes
    if (method === 'GET' && (pathname === '/' || pathname === '/family' || pathname === '/index.html')) {
      return serveFile(res, PUBLIC_DIR, 'index.html', 'no-cache');
    }

    // Public static files
    if (method === 'GET') {
      return serveFile(res, PUBLIC_DIR, pathname);
    }

    sendJson(res, 404, { error: 'Route not found' });
  } catch (err) {
    console.error('[mile-monkey] request error:', err);
    sendJson(res, 500, { error: err?.message || 'Internal server error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Mile Monkey LLC server listening on http://${HOST}:${PORT}`);
  console.log(`DATA_DIR=${DATA_DIR} | AI=${getAiStatus().label}`);
});
