// Curated US freight hubs, major highway junctions, and Prime Inc. terminals
export const US_HUBS = [
  { name: 'Springfield, MO', state: 'MO', lat: 37.209, lng: -93.2923, primeTerminal: true, highway: 'I-44', notes: 'Prime Inc. HQ & Millennium Building' },
  { name: 'Salt Lake City, UT', state: 'UT', lat: 40.7608, lng: -111.891, primeTerminal: true, highway: 'I-80 / I-15', notes: 'Prime Inc. Western Terminal' },
  { name: 'Pittston, PA', state: 'PA', lat: 41.3259, lng: -75.7894, primeTerminal: true, highway: 'I-81', notes: 'Prime Inc. Northeast Terminal' },
  { name: 'Decatur, IN', state: 'IN', lat: 40.8306, lng: -84.9291, primeTerminal: true, highway: 'US-27 / I-69', notes: 'Prime Inc. Midwest Drop Yard' },
  { name: 'Minooka, IL', state: 'IL', lat: 41.4553, lng: -88.2615, primeTerminal: true, highway: 'I-80', notes: 'Prime Inc. Chicagoland Terminal' },
  { name: 'Laredo, TX', state: 'TX', lat: 27.5306, lng: -99.4803, primeTerminal: true, highway: 'I-35', notes: 'Prime Inc. Southern Border Yard' },

  { name: 'Salinas, CA', state: 'CA', lat: 36.6777, lng: -121.6555, highway: 'US-101 / I-5', notes: 'Salad Bowl Produce Hub' },
  { name: 'Ontario, CA', state: 'CA', lat: 34.0633, lng: -117.6509, highway: 'I-10 / I-15', notes: 'Inland Empire Cold Storage Hub' },
  { name: 'Barstow, CA', state: 'CA', lat: 34.8958, lng: -117.0173, highway: 'I-40 / I-15', notes: 'Mojave Junction Fuel & Scale' },
  { name: 'Bakersfield, CA', state: 'CA', lat: 35.3733, lng: -119.0187, highway: 'CA-99 / I-5', notes: 'Central Valley Produce' },
  { name: 'Fresno, CA', state: 'CA', lat: 36.7378, lng: -119.7871, highway: 'CA-99', notes: 'Central Valley Reefer Hub' },
  { name: 'Sacramento, CA', state: 'CA', lat: 38.5816, lng: -121.4944, highway: 'I-80 / I-5', notes: 'Donner Corridor Gateway' },
  { name: 'Los Angeles, CA', state: 'CA', lat: 34.0522, lng: -118.2437, highway: 'I-10 / I-5' },
  { name: 'Yuma, AZ', state: 'AZ', lat: 32.6927, lng: -114.6277, highway: 'I-8', notes: 'Winter Greens Produce Capital' },
  { name: 'Phoenix, AZ', state: 'AZ', lat: 33.4484, lng: -112.074, highway: 'I-10' },
  { name: 'Flagstaff, AZ', state: 'AZ', lat: 35.1983, lng: -111.6513, highway: 'I-40', notes: 'High Altitude 6,910 ft Pass' },
  { name: 'Tucson, AZ', state: 'AZ', lat: 32.2226, lng: -110.9747, highway: 'I-10' },
  { name: 'Las Vegas, NV', state: 'NV', lat: 36.1699, lng: -115.1398, highway: 'I-15' },
  { name: 'Reno, NV', state: 'NV', lat: 39.5296, lng: -119.8138, highway: 'I-80', notes: 'Eastern Sierra Staging' },
  { name: 'Portland, OR', state: 'OR', lat: 45.5152, lng: -122.6784, highway: 'I-84 / I-5', notes: 'Columbia Gorge Gateway' },
  { name: 'Medford, OR', state: 'OR', lat: 42.3265, lng: -122.8756, highway: 'I-5', notes: 'Siskiyou Pass Corridor' },
  { name: 'Seattle, WA', state: 'WA', lat: 47.6062, lng: -122.3321, highway: 'I-5 / I-90' },
  { name: 'Yakima, WA', state: 'WA', lat: 46.6021, lng: -120.5059, highway: 'I-82', notes: 'Apples & Hops Reefer Hub' },
  { name: 'Spokane, WA', state: 'WA', lat: 47.6588, lng: -117.426, highway: 'I-90' },
  { name: 'Boise, ID', state: 'ID', lat: 43.615, lng: -116.2023, highway: 'I-84' },
  { name: 'Twin Falls, ID', state: 'ID', lat: 42.5558, lng: -114.4701, highway: 'I-84', notes: 'Dairy & Potato Processing' },
  { name: 'Missoula, MT', state: 'MT', lat: 46.8721, lng: -113.994, highway: 'I-90' },
  { name: 'Billings, MT', state: 'MT', lat: 45.7833, lng: -108.5007, highway: 'I-90 / I-94' },
  { name: 'Cheyenne, WY', state: 'WY', lat: 41.14, lng: -104.8202, highway: 'I-80 / I-25', notes: 'High-Wind Corridor Watch' },
  { name: 'Denver, CO', state: 'CO', lat: 39.7392, lng: -104.9903, highway: 'I-70 / I-25' },
  { name: 'Grand Junction, CO', state: 'CO', lat: 39.0639, lng: -108.5506, highway: 'I-70', notes: 'West Slope Rockies Exit' },
  { name: 'Albuquerque, NM', state: 'NM', lat: 35.0844, lng: -106.6504, highway: 'I-40 / I-25' },
  { name: 'El Paso, TX', state: 'TX', lat: 31.7619, lng: -106.485, highway: 'I-10' },
  { name: 'Amarillo, TX', state: 'TX', lat: 35.222, lng: -101.8313, highway: 'I-40', notes: 'Beef & Dairy Corridor' },
  { name: 'Dodge City, KS', state: 'KS', lat: 37.7528, lng: -100.0171, highway: 'US-50 / US-400', notes: 'Major Beef Processing Hub' },
  { name: 'Wichita, KS', state: 'KS', lat: 37.6872, lng: -97.3301, highway: 'I-35 / I-135' },
  { name: 'Kansas City, MO', state: 'MO', lat: 39.0997, lng: -94.5786, highway: 'I-70 / I-35' },
  { name: 'St. Louis, MO', state: 'MO', lat: 38.627, lng: -90.1994, highway: 'I-70 / I-44' },
  { name: 'Oklahoma City, OK', state: 'OK', lat: 35.4676, lng: -97.5164, highway: 'I-40 / I-35' },
  { name: 'Tulsa, OK', state: 'OK', lat: 36.154, lng: -95.9928, highway: 'I-44' },
  { name: 'Dallas, TX', state: 'TX', lat: 32.7767, lng: -96.797, highway: 'I-20 / I-35' },
  { name: 'Fort Worth, TX', state: 'TX', lat: 32.7555, lng: -97.3308, highway: 'I-35W / I-20' },
  { name: 'San Antonio, TX', state: 'TX', lat: 29.4241, lng: -98.4936, highway: 'I-35 / I-10' },
  { name: 'Houston, TX', state: 'TX', lat: 29.7604, lng: -95.3698, highway: 'I-10 / I-45' },
  { name: 'Little Rock, AR', state: 'AR', lat: 34.7465, lng: -92.2896, highway: 'I-40 / I-30' },
  { name: 'Memphis, TN', state: 'TN', lat: 35.1495, lng: -90.049, highway: 'I-40 / I-55' },
  { name: 'Nashville, TN', state: 'TN', lat: 36.1627, lng: -86.7816, highway: 'I-40 / I-65' },
  { name: 'Knoxville, TN', state: 'TN', lat: 35.9606, lng: -83.9207, highway: 'I-40 / I-75' },
  { name: 'New Orleans, LA', state: 'LA', lat: 29.9511, lng: -90.0715, highway: 'I-10' },
  { name: 'Jackson, MS', state: 'MS', lat: 32.2988, lng: -90.1848, highway: 'I-20 / I-55' },
  { name: 'Birmingham, AL', state: 'AL', lat: 33.5186, lng: -86.8104, highway: 'I-20 / I-65' },
  { name: 'Atlanta, GA', state: 'GA', lat: 33.749, lng: -84.388, highway: 'I-75 / I-85 / I-20' },
  { name: 'Savannah, GA', state: 'GA', lat: 32.0809, lng: -81.0912, highway: 'I-16 / I-95', notes: 'Port Reefer Import Hub' },
  { name: 'Jacksonville, FL', state: 'FL', lat: 30.3322, lng: -81.6557, highway: 'I-95 / I-10' },
  { name: 'Orlando, FL', state: 'FL', lat: 28.5383, lng: -81.3792, highway: 'I-4' },
  { name: 'Tampa, FL', state: 'FL', lat: 27.9506, lng: -82.4572, highway: 'I-75 / I-4' },
  { name: 'Miami, FL', state: 'FL', lat: 25.7617, lng: -80.1918, highway: 'I-95', notes: 'Floral & Produce Port Hub' },
  { name: 'Charlotte, NC', state: 'NC', lat: 35.2271, lng: -80.8431, highway: 'I-85 / I-77' },
  { name: 'Raleigh, NC', state: 'NC', lat: 35.7796, lng: -78.6382, highway: 'I-40 / I-85' },
  { name: 'Richmond, VA', state: 'VA', lat: 37.5407, lng: -77.436, highway: 'I-95 / I-64' },
  { name: 'Baltimore, MD', state: 'MD', lat: 39.2904, lng: -76.6122, highway: 'I-95 / I-70' },
  { name: 'Harrisburg, PA', state: 'PA', lat: 40.2732, lng: -76.8867, highway: 'I-81 / I-76' },
  { name: 'Pittsburgh, PA', state: 'PA', lat: 40.4406, lng: -79.9959, highway: 'I-76 / I-79' },
  { name: 'Newark, NJ', state: 'NJ', lat: 40.7357, lng: -74.1724, highway: 'I-95 / I-78', notes: 'Northeast Cold Chain' },
  { name: 'Albany, NY', state: 'NY', lat: 42.6526, lng: -73.7562, highway: 'I-87 / I-90' },
  { name: 'Buffalo, NY', state: 'NY', lat: 42.8864, lng: -78.8784, highway: 'I-90' },
  { name: 'Boston, MA', state: 'MA', lat: 42.3601, lng: -71.0589, highway: 'I-90 / I-95' },
  { name: 'Columbus, OH', state: 'OH', lat: 39.9612, lng: -82.9988, highway: 'I-70 / I-71' },
  { name: 'Cincinnati, OH', state: 'OH', lat: 39.1031, lng: -84.512, highway: 'I-75 / I-71' },
  { name: 'Indianapolis, IN', state: 'IN', lat: 39.7684, lng: -86.1581, highway: 'I-70 / I-65' },
  { name: 'Louisville, KY', state: 'KY', lat: 38.2527, lng: -85.7585, highway: 'I-65 / I-64' },
  { name: 'Detroit, MI', state: 'MI', lat: 42.3314, lng: -83.0458, highway: 'I-75 / I-94' },
  { name: 'Chicago, IL', state: 'IL', lat: 41.8781, lng: -87.6298, highway: 'I-80 / I-90 / I-55' },
  { name: 'Milwaukee, WI', state: 'WI', lat: 43.0389, lng: -87.9065, highway: 'I-94' },
  { name: 'Green Bay, WI', state: 'WI', lat: 44.5133, lng: -88.0133, highway: 'I-43 / I-41', notes: 'America\'s Dairyland Reefer Hub' },
  { name: 'Minneapolis, MN', state: 'MN', lat: 44.9778, lng: -93.265, highway: 'I-94 / I-35' },
  { name: 'Des Moines, IA', state: 'IA', lat: 41.5868, lng: -93.625, highway: 'I-80 / I-35' },
  { name: 'Omaha, NE', state: 'NE', lat: 41.2565, lng: -95.9345, highway: 'I-80', notes: 'Midwest Beef & Pork Corridor' },
  { name: 'North Platte, NE', state: 'NE', lat: 41.1239, lng: -100.7654, highway: 'I-80' },
  { name: 'Sioux Falls, SD', state: 'SD', lat: 43.546, lng: -96.7313, highway: 'I-90 / I-29' },
  { name: 'Rapid City, SD', state: 'SD', lat: 44.0805, lng: -103.231, highway: 'I-90' },
  { name: 'Fargo, ND', state: 'ND', lat: 46.8772, lng: -96.7898, highway: 'I-94 / I-29' },
];

const TO_RAD = Math.PI / 180;

export function haversineMiles(a, b) {
  const R = 3958.8;
  const dLat = (b.lat - a.lat) * TO_RAD;
  const dLng = (b.lng - a.lng) * TO_RAD;
  const lat1 = a.lat * TO_RAD;
  const lat2 = b.lat * TO_RAD;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function resolveCity(rawInput) {
  const raw = String(rawInput || '').trim();
  if (!raw) return null;

  // Support explicit lat,lng format
  const coordMatch = raw.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lng = Number(coordMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return { name: `${lat.toFixed(2)}, ${lng.toFixed(2)}`, state: 'US', lat, lng, highway: 'Custom GPS' };
    }
  }

  const lower = raw.toLowerCase().replace(/\s+/g, ' ');
  const exact = US_HUBS.find((c) => c.name.toLowerCase() === lower);
  if (exact) return exact;

  const cityOnly = lower.split(',')[0].trim();
  const byCity = US_HUBS.find((c) => c.name.split(',')[0].toLowerCase() === cityOnly);
  if (byCity) return byCity;

  const partial = US_HUBS.find(
    (c) => c.name.toLowerCase().includes(lower) || lower.includes(c.name.split(',')[0].toLowerCase())
  );
  return partial || null;
}

function pointToSegmentDistDeg(p, a, b) {
  const dx = b.lng - a.lng;
  const dy = b.lat - a.lat;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.lng - a.lng, p.lat - a.lat);
  let t = ((p.lng - a.lng) * dx + (p.lat - a.lat) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projLng = a.lng + t * dx;
  const projLat = a.lat + t * dy;
  return { dist: Math.hypot(p.lng - projLng, p.lat - projLat), t };
}

export function estimateHighwayRoute(originInput, destInput, loadedMilesOverride = null) {
  const origin = resolveCity(originInput) || US_HUBS[0];
  const dest = resolveCity(destInput) || US_HUBS[6];

  const directMiles = haversineMiles(origin, dest);
  const crossesRockies =
    (origin.lng < -104 && dest.lng > -104) || (dest.lng < -104 && origin.lng > -104);
  const circuity = crossesRockies ? 1.19 : 1.16;
  const estimatedMiles = Math.max(
    45,
    Number.isFinite(Number(loadedMilesOverride)) && Number(loadedMilesOverride) > 0
      ? Math.round(Number(loadedMilesOverride))
      : Math.round(directMiles * circuity)
  );

  // Choose up to 4 corridor hubs near the straight line for realistic interstate curve
  const candidates = [];
  for (const hub of US_HUBS) {
    if (hub.name === origin.name || hub.name === dest.name) continue;
    const seg = pointToSegmentDistDeg(hub, origin, dest);
    if (typeof seg === 'object' && seg.t > 0.1 && seg.t < 0.9 && seg.dist < 3.4) {
      candidates.push({ hub, t: seg.t, dist: seg.dist });
    }
  }
  candidates.sort((a, b) => a.t - b.t);

  const selectedIntermediates = [];
  for (const item of candidates) {
    const prevT = selectedIntermediates.length
      ? selectedIntermediates[selectedIntermediates.length - 1].t
      : 0;
    if (item.t - prevT >= 0.18 && selectedIntermediates.length < 4) {
      selectedIntermediates.push(item);
    }
  }

  const waypoints = [origin, ...selectedIntermediates.map((c) => c.hub), dest].map((pt) => ({
    name: pt.name,
    state: pt.state,
    lat: pt.lat,
    lng: pt.lng,
    highway: pt.highway || 'Interstate',
    primeTerminal: Boolean(pt.primeTerminal),
  }));

  const statesCrossed = [...new Set(waypoints.map((w) => w.state).filter(Boolean))];
  const advisories = buildCorridorAdvisories(waypoints, estimatedMiles);
  const recommendedStops = buildRecommendedStops(waypoints, estimatedMiles);

  return {
    origin,
    dest,
    estimatedMiles,
    waypoints,
    statesCrossed,
    advisories,
    recommendedStops,
  };
}

function buildCorridorAdvisories(waypoints, miles) {
  const names = waypoints.map((w) => w.name).join(' ');
  const states = new Set(waypoints.map((w) => w.state));
  const list = [];

  if (states.has('CO') || names.includes('Grand Junction') || names.includes('Denver')) {
    list.push({
      severity: 'caution',
      title: 'I-70 Eisenhower Tunnel & Vail Pass (11,158 ft)',
      detail: 'Verify engine brake & brake stroke before descending grades; Colorado chain law season Sept–May requires carrying chains.',
    });
  }
  if (states.has('WY') || names.includes('Cheyenne')) {
    list.push({
      severity: 'caution',
      title: 'I-80 Wyoming Crosswind Advisory',
      detail: 'High profile reefer trailers are sensitive to Elk Mountain gusts (45+ mph). Check WYDOT blow-over alerts before Rawlins.',
    });
  }
  if (states.has('AZ') && (names.includes('Flagstaff') || states.includes('NM'))) {
    list.push({
      severity: 'info',
      title: 'I-40 Mogollon Rim Altitude (6,910 ft)',
      detail: 'Steep pull climbing into Flagstaff; reefer compressor works smoothly in thin cool air, watch radiator temp on summer climbs.',
    });
  }
  if (states.has('CA') && (names.includes('Sacramento') || names.includes('Reno'))) {
    list.push({
      severity: 'caution',
      title: 'I-80 Donner Pass & 55 MPH California Limit',
      detail: 'CA enforces strict 55 MPH statewide truck speed limit & CARB TRU reefer compliance registration. Plan extra 2.5 hrs inside CA.',
    });
  }
  if (states.has('OR') || states.has('WA')) {
    list.push({
      severity: 'info',
      title: 'Pacific Northwest Gorge / Mountain Grades',
      detail: 'Check ODOT TripCheck for I-84 Columbia Gorge gusts and Snoqualmie I-90 pass visibility.',
    });
  }
  if (states.has('PA') || states.has('NJ') || states.has('NY')) {
    list.push({
      severity: 'info',
      title: 'Northeast Toll & Tight Dock Advisory',
      detail: 'Pre-plan E-ZPass toll balance ($85–$140 corridor) and book reserved Love\'s/TA parking before 16:00 local time.',
    });
  }
  if (miles > 1400) {
    list.push({
      severity: 'good',
      title: 'Long-Haul Reefer Pre-Cool & CAT Scale',
      detail: 'Pre-cool trailer 90 min before shipper dock, inspect fuel cap & chute condition, and CAT scale immediately after loading.',
    });
  }
  if (list.length === 0) {
    list.push({
      severity: 'good',
      title: 'Clear Interstate Reefer Corridor',
      detail: 'Standard Prime eco-cruise corridor. Run continuous reefer check every 4 hrs and confirm washout receipt prior to pickup.',
    });
  }
  return list;
}

function buildRecommendedStops(waypoints, totalMiles) {
  const brands = ["Love's Travel Stop", 'Pilot Flying J', 'TA Petro Stopping Center', 'Prime Inc. Terminal'];
  const stops = [];
  if (waypoints.length <= 2) {
    const midLat = (waypoints[0].lat + waypoints[1].lat) / 2;
    const midLng = (waypoints[0].lng + waypoints[1].lng) / 2;
    stops.push({
      label: `${brands[0]} near corridor midpoint`,
      mileMarker: Math.round(totalMiles / 2),
      lat: Number(midLat.toFixed(4)),
      lng: Number(midLng.toFixed(4)),
      type: 'Fuel & 30-Min Break',
    });
    return stops;
  }

  for (let i = 1; i < waypoints.length - 1; i += 1) {
    const wp = waypoints[i];
    const ratio = i / (waypoints.length - 1);
    stops.push({
      label: wp.primeTerminal ? `Prime Inc. Terminal — ${wp.name}` : `${brands[i % 3]} — ${wp.name}`,
      mileMarker: Math.round(totalMiles * ratio),
      lat: wp.lat,
      lng: wp.lng,
      type: wp.primeTerminal ? 'Prime Terminal Fuel / Wash / Maint' : 'Fuel, CAT Scale & Sleeper Parking',
    });
  }
  return stops;
}

export function buildTripPlan(rawParams = {}, profile = {}) {
  const ownerSplitPct = Number(profile.ownerSplitPct ?? 72);
  const weeklyFixedCost = Number(profile.weeklyFixedCost ?? 1385);
  const defaultMpg = Number(profile.targetMpg ?? 8.5);

  const route = estimateHighwayRoute(
    rawParams.origin || 'Green Bay, WI',
    rawParams.destination || 'Salinas, CA',
    rawParams.loadedMiles
  );

  const loadedMiles = route.estimatedMiles;
  const deadheadMiles = Math.max(0, Math.round(Number(rawParams.deadheadMiles ?? 55)));
  const totalMiles = loadedMiles + deadheadMiles;
  const deadheadPct = totalMiles > 0 ? Number(((deadheadMiles / totalMiles) * 100).toFixed(1)) : 0;

  const grossLinehaul = Math.max(0, Number(rawParams.grossLinehaul ?? 4650));
  const fuelSurcharge = Math.max(0, Number(rawParams.fuelSurcharge ?? 810));
  const accessorials = Math.max(0, Number(rawParams.accessorials ?? 0));
  const totalGrossRevenue = grossLinehaul + fuelSurcharge + accessorials;
  const ownerSettlement = Number(
    (grossLinehaul * (ownerSplitPct / 100) + fuelSurcharge + accessorials).toFixed(2)
  );

  const reeferTempF = Number(rawParams.reeferTempF ?? 34);
  const reeferMode = rawParams.reeferMode === 'cycle' ? 'cycle' : 'continuous';
  const cruiseMph = Math.min(72, Math.max(52, Number(rawParams.cruiseMph ?? 64)));
  const tractorMpg = Math.min(12, Math.max(5, Number(rawParams.tractorMpg ?? defaultMpg)));
  const dieselPrice = Math.min(7, Math.max(2, Number(rawParams.dieselPrice ?? 3.82)));
  const reeferFuelPrice = Math.min(7, Math.max(2, Number(rawParams.reeferFuelPrice ?? 3.45)));
  const tollsAndScales = Math.max(0, Number(rawParams.tollsAndScales ?? Math.round(totalMiles * 0.045)));

  const dailyDriveLimit = Math.min(11, Math.max(2, Number(rawParams.dailyDriveAvail ?? 11)));
  let cycleHoursLeft = Math.min(70, Math.max(1, Number(rawParams.cycleHoursLeft ?? 56)));

  // HOS Multi-Day Timeline Engine
  const totalDriveHoursNeeded = totalMiles / cruiseMph;
  const startDt = rawParams.departureIso ? new Date(rawParams.departureIso) : new Date();
  const baseMs = Number.isNaN(startDt.getTime()) ? Date.now() : startDt.getTime();

  let remainingDrive = totalDriveHoursNeeded;
  let dayIndex = 1;
  let elapsedHours = 0;
  let milesCovered = 0;
  let needsRestart = false;
  const schedule = [];

  while (remainingDrive > 0.05 && dayIndex <= 14) {
    if (cycleHoursLeft < 2.0) {
      needsRestart = true;
      const startTime = new Date(baseMs + elapsedHours * 3600000);
      elapsedHours += 34;
      const endTime = new Date(baseMs + elapsedHours * 3600000);
      cycleHoursLeft = 70;
      schedule.push({
        day: dayIndex,
        type: 'restart',
        title: '34-Hour FMCSA Cycle Restart',
        driveHours: 0,
        breakHours: 34,
        milesLeg: 0,
        cumulativeMiles: Math.round(milesCovered),
        startIso: startTime.toISOString(),
        endIso: endTime.toISOString(),
        summary: '70-hr/8-day clock replenished to 70.0 hrs at truck stop sleeper berth.',
      });
      dayIndex += 1;
      continue;
    }

    const shiftCap = dayIndex === 1 ? dailyDriveLimit : 11;
    const driveToday = Math.min(remainingDrive, shiftCap, Math.max(0, cycleHoursLeft - 0.75));
    const prePostOnDuty = 0.75; // Pre-trip, fueling, scale check
    const needsMidBreak = driveToday > 7.8;
    const midBreak = needsMidBreak ? 0.5 : 0;
    const legMiles = Math.round(driveToday * cruiseMph);
    const startTime = new Date(baseMs + elapsedHours * 3600000);

    const onDutyShiftHours = driveToday + prePostOnDuty;
    cycleHoursLeft = Math.max(0, cycleHoursLeft - onDutyShiftHours);
    elapsedHours += driveToday + prePostOnDuty + midBreak;
    remainingDrive = Math.max(0, remainingDrive - driveToday);
    milesCovered = Math.min(totalMiles, milesCovered + legMiles);
    const arrivalTime = new Date(baseMs + elapsedHours * 3600000);

    const isFinalLeg = remainingDrive <= 0.05;
    schedule.push({
      day: dayIndex,
      type: isFinalLeg ? 'delivery' : 'drive',
      title: isFinalLeg ? `Day ${dayIndex}: Final Push & Consignee Delivery` : `Day ${dayIndex}: Interstate Drive Shift`,
      driveHours: Number(driveToday.toFixed(1)),
      breakHours: midBreak,
      milesLeg: legMiles,
      cumulativeMiles: Math.round(milesCovered),
      cycleRemaining: Number(cycleHoursLeft.toFixed(1)),
      startIso: startTime.toISOString(),
      endIso: arrivalTime.toISOString(),
      summary: isFinalLeg
        ? `Drive ${driveToday.toFixed(1)}h (${legMiles} mi) to ${route.dest.name}${needsMidBreak ? ' w/ 30m FMCSA break' : ''}. Arrival & dock check-in.`
        : `Drive ${driveToday.toFixed(1)}h (${legMiles} mi)${needsMidBreak ? ' incl. 30m break at hr 8' : ''}, then 10h Sleeper Berth reset.`,
    });

    if (!isFinalLeg) {
      elapsedHours += 10; // mandatory 10h sleeper berth
    }
    dayIndex += 1;
  }

  const transitDays = Math.max(0.5, Number((elapsedHours / 24).toFixed(2)));
  const etaIso = new Date(baseMs + elapsedHours * 3600000).toISOString();

  // Reefer fuel burn math (gal/hr depends on Continuous vs Cycle and Frozen vs Chilled)
  const isFrozen = reeferTempF <= 25;
  const reeferBurnGph =
    reeferMode === 'continuous' ? (isFrozen ? 0.88 : 0.72) : isFrozen ? 0.48 : 0.36;
  const reeferTotalHours = Number((elapsedHours + 2.5).toFixed(1)); // +2.5h pre-cool & dock staging
  const reeferGallons = Number((reeferTotalHours * reeferBurnGph).toFixed(1));
  const reeferFuelCost = Number((reeferGallons * reeferFuelPrice).toFixed(2));

  const tractorGallons = Number((totalMiles / tractorMpg).toFixed(1));
  const tractorFuelCost = Number((tractorGallons * dieselPrice).toFixed(2));
  const fixedCostProRata = Number(((transitDays / 7) * weeklyFixedCost).toFixed(2));

  const totalOperatingCost = Number(
    (tractorFuelCost + reeferFuelCost + fixedCostProRata + tollsAndScales).toFixed(2)
  );
  const netProfit = Number((ownerSettlement - totalOperatingCost).toFixed(2));
  const grossRpm = totalMiles > 0 ? Number((totalGrossRevenue / totalMiles).toFixed(2)) : 0;
  const settlementRpm = totalMiles > 0 ? Number((ownerSettlement / totalMiles).toFixed(2)) : 0;
  const netPerMile = totalMiles > 0 ? Number((netProfit / totalMiles).toFixed(2)) : 0;
  const breakEvenCpm = totalMiles > 0 ? Number((totalOperatingCost / totalMiles).toFixed(2)) : 0;
  const effectivePerDriveHr =
    totalDriveHoursNeeded > 0 ? Number((netProfit / totalDriveHoursNeeded).toFixed(2)) : 0;

  let loadGrade = 'PASS';
  if (netPerMile >= 1.35) loadGrade = 'A+';
  else if (netPerMile >= 1.05) loadGrade = 'A';
  else if (netPerMile >= 0.75) loadGrade = 'B';
  else if (netPerMile >= 0.45) loadGrade = 'C';

  return {
    inputs: {
      origin: route.origin.name,
      destination: route.dest.name,
      loadedMiles,
      deadheadMiles,
      totalMiles,
      deadheadPct,
      grossLinehaul,
      fuelSurcharge,
      accessorials,
      commodity: String(rawParams.commodity || 'Refrigerated Produce & Dairy').trim(),
      reeferTempF,
      reeferMode,
      cruiseMph,
      tractorMpg,
      dieselPrice,
      reeferFuelPrice,
      tollsAndScales,
      dailyDriveAvail: dailyDriveLimit,
      cycleHoursLeft: Number(rawParams.cycleHoursLeft ?? 56),
    },
    route,
    hos: {
      totalDriveHours: Number(totalDriveHoursNeeded.toFixed(1)),
      totalElapsedHours: Number(elapsedHours.toFixed(1)),
      transitDays,
      etaIso,
      needsRestart,
      schedule,
    },
    economics: {
      ownerSplitPct,
      totalGrossRevenue,
      ownerSettlement,
      tractorGallons,
      tractorFuelCost,
      reeferBurnGph,
      reeferTotalHours,
      reeferGallons,
      reeferFuelCost,
      fixedCostProRata,
      tollsAndScales,
      totalOperatingCost,
      netProfit,
      grossRpm,
      settlementRpm,
      netPerMile,
      breakEvenCpm,
      effectivePerDriveHr,
      loadGrade,
    },
  };
}

export function parseDispatchText(rawText = '') {
  const text = String(rawText || '').trim();
  const out = {};

  // Match "Origin City, ST to Dest City, ST" or "Origin -> Dest"
  const laneMatch = text.match(
    /([A-Za-z.\s]+,\s*[A-Z]{2})\s*(?:to|->|—|-|–)\s*([A-Za-z.\s]+,\s*[A-Z]{2})/i
  );
  if (laneMatch) {
    const o = resolveCity(laneMatch[1]);
    const d = resolveCity(laneMatch[2]);
    if (o) out.origin = o.name;
    if (d) out.destination = d.name;
  }

  // Loaded miles
  const loadedMatch = text.match(/(\d[\d,]*)\s*(?:loaded\s*)?mi(?:les)?(?!\s*(?:dh|deadhead))/i);
  if (loadedMatch) out.loadedMiles = Number(loadedMatch[1].replace(/,/g, ''));

  // Deadhead miles
  const dhMatch = text.match(/(\d[\d,]*)\s*(?:mi(?:les)?\s*)?(?:dh|deadhead)/i) ||
    text.match(/(?:dh|deadhead)\s*[:=]?\s*(\d[\d,]*)/i);
  if (dhMatch) out.deadheadMiles = Number(dhMatch[1].replace(/,/g, ''));

  // Linehaul / Gross pay
  const lhMatch =
    text.match(/(?:linehaul|lh|gross|pay)\s*[:=]?\s*\$?\s*(\d[\d,]*(?:\.\d{1,2})?)/i) ||
    text.match(/\$\s*(\d[\d,]*(?:\.\d{1,2})?)/);
  if (lhMatch) out.grossLinehaul = Number(lhMatch[1].replace(/,/g, ''));

  // FSC
  const fscMatch = text.match(/(?:fsc|fuel\s*surcharge)\s*[:=]?\s*\$?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
  if (fscMatch) out.fuelSurcharge = Number(fscMatch[1].replace(/,/g, ''));

  // Accessorials
  const accMatch = text.match(/(?:stop|detention|acc(?:essorial)?)\s*[:=]?\s*\$?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
  if (accMatch) out.accessorials = Number(accMatch[1].replace(/,/g, ''));

  // Reefer temp
  const tempMatch = text.match(/(-?\d+)\s*°?\s*F\b/i);
  if (tempMatch) out.reeferTempF = Number(tempMatch[1]);

  if (/cycle/i.test(text) && !/hours?/i.test(text.match(/cycle\s*[:=]?\s*\d+/i)?.[0] || '')) {
    out.reeferMode = 'cycle';
  }
  if (/continuous|cont\b/i.test(text)) out.reeferMode = 'continuous';

  // Cycle hours
  const cycleHrsMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours)\s*(?:cycle|left|70)/i);
  if (cycleHrsMatch) out.cycleHoursLeft = Number(cycleHrsMatch[1]);

  // Commodity keywords
  const commMatch = text.match(/(?:commodity|freight|cargo|hauling)\s*[:=]?\s*([^|\n.;]+)/i);
  if (commMatch) {
    out.commodity = commMatch[1].trim();
  } else {
    const foodKeywords = ['cheese', 'produce', 'beef', 'pork', 'poultry', 'chicken', 'ice cream', 'apples', 'lettuce', 'berries', 'dairy', 'salmon', 'frozen'];
    const found = foodKeywords.find((k) => text.toLowerCase().includes(k));
    if (found) out.commodity = `Refrigerated ${found.charAt(0).toUpperCase() + found.slice(1)}`;
  }

  return out;
}
