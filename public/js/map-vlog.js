import {
  apiFetch,
  attachAtlasTileLayer,
  closeModal,
  escapeHtml,
  formatDateTime,
  formatShortDate,
  openModal,
  showToast,
} from './api.js';

const LOWER_48_STATES = [
  'AL', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'ID', 'IL', 'IN',
  'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT',
  'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA',
  'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
];

const VLOG_IMAGE_CHOICES = [
  { label: 'Our Rig: Freightliner #663122 (Prime Reefer)', value: '/images/actual_truck.jpg' },
  { label: 'Miles the Mascot (Co-Pilot Mirror Shot)', value: '/images/miles_mascot.jpg' },
  { label: 'Scenic Southwest Sunset (Flagstaff I-40)', value: '/images/vlog_southwest.jpg' },
  { label: 'Rocky Mountain Sunrise (Vail Pass I-70)', value: '/images/vlog_rockies.jpg' },
  { label: 'Classic Highway Diner at Dusk', value: '/images/vlog_diner.jpg' },
  { label: 'Pacific Northwest Gorge (I-84)', value: '/images/vlog_pacific.jpg' },
];

export class MapVlogView {
  constructor(container, app) {
    this.container = container;
    this.app = app;
    this.feed = null;
    this.map = null;
    this.layerGroup = null;
    this.replayMarker = null;
    this.replayTimer = null;
    this.mapFilter = 'all'; // 'all' | 'active' | 'vlogs'
    this.selectedRouteId = null;
    this.selectedTag = 'All';
    this.searchQuery = '';
  }

  async loadAndRender() {
    this.feed = await apiFetch('/api/public/feed');
    this.render();
  }

  render() {
    if (!this.feed) return;
    const { brand, liveStatus, statesVisited, publicRoutes, vlogPosts } = this.feed;
    const isOwner = this.app.canEdit();
    const pctRun = liveStatus.milesTotalOnRun
      ? Math.min(100, Math.round((liveStatus.milesCompletedOnRun / liveStatus.milesTotalOnRun) * 100))
      : 68;

    const sortedPosts = vlogPosts || [];
    const featuredPost = sortedPosts.find((p) => p.featured) || sortedPosts[0] || null;

    const filteredPosts = sortedPosts.filter((p) => {
      if (featuredPost && p.id === featuredPost.id && this.selectedTag === 'All' && !this.searchQuery) {
        return false;
      }
      const tagOk =
        this.selectedTag === 'All' || (Array.isArray(p.tags) && p.tags.includes(this.selectedTag));
      const q = this.searchQuery.trim().toLowerCase();
      const searchOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.locationName.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.cargoSnapshot.toLowerCase().includes(q);
      return tagOk && searchOk;
    });

    const tagsList = ['All', 'Mountain Pass', 'Road Food', 'Reefer Life', 'Scenic', 'Milestone'];

    this.container.innerHTML = `
      <!-- LIVE RIG MASTHEAD -->
      <div class="rig-masthead">
        <div class="rig-hero-photo-wrap">
          <img src="/images/actual_truck.jpg" alt="Freightliner Cascadia Unit 663122 pulling Prime Inc. Eco Reefer 232097" class="rig-hero-photo" />
          <div class="rig-photo-caption">
            <span><strong>${escapeHtml(brand.truckName)}</strong> · ${escapeHtml(brand.trailerType)}</span>
            <span class="mono">${escapeHtml(liveStatus.speedMph)} MPH · ${escapeHtml(liveStatus.reeferTempF)}°F ${escapeHtml(liveStatus.reeferMode)}</span>
          </div>
        </div>

        <div class="paper-card rig-telemetry-panel">
          <div>
            <div class="rig-status-top">
              <div>
                <span class="stamp-badge stamp-amber" id="rig-status-badge">${escapeHtml(liveStatus.statusBadge)}</span>
                <h2 class="rig-city" id="rig-current-city">${escapeHtml(liveStatus.cityState)}</h2>
                <p class="rig-highway">${escapeHtml(liveStatus.highway)} · ${escapeHtml(liveStatus.heading)}</p>
              </div>
              ${
                isOwner
                  ? `<button type="button" class="btn btn-primary btn-sm" id="btn-open-checkin">Update Location</button>`
                  : `<span class="stamp-badge stamp-pine">Live Tracker</span>`
              }
            </div>

            <div class="rig-specs-grid">
              <div>
                <div class="rig-spec-label">Current Freight</div>
                <div class="rig-spec-val">${escapeHtml(liveStatus.cargo)}</div>
              </div>
              <div>
                <div class="rig-spec-label">Reefer Setpoint</div>
                <div class="rig-spec-val mono">${escapeHtml(liveStatus.reeferTempF)}°F · ${escapeHtml(liveStatus.reeferMode)}</div>
              </div>
              <div>
                <div class="rig-spec-label">Next Delivery ETA</div>
                <div class="rig-spec-val">${escapeHtml(liveStatus.etaText)}</div>
              </div>
              <div>
                <div class="rig-spec-label">Last Check-In</div>
                <div class="rig-spec-val">${escapeHtml(formatDateTime(liveStatus.updatedAt))}</div>
              </div>
            </div>

            <div style="margin-top: 10px;">
              <div style="display:flex; justify-content:space-between; font-size:0.78rem; color:var(--ink-muted);">
                <span>Active Run Progress</span>
                <span class="mono">${Number(liveStatus.milesCompletedOnRun || 0).toLocaleString()} / ${Number(liveStatus.milesTotalOnRun || 0).toLocaleString()} mi (${pctRun}%)</span>
              </div>
              <div class="rig-progress-track">
                <div class="rig-progress-fill" style="width:${pctRun}%"></div>
              </div>
            </div>
          </div>

          <div class="miles-copilot-strip">
            <button type="button" class="miles-polaroid-btn" id="btn-view-miles" title="View Miles the Mascot riding shotgun">
              <img src="/images/miles_mascot.jpg" alt="Miles the monkey mascot sitting in the passenger window mirror of Unit 663122" class="miles-polaroid-thumb" />
            </button>
            <div class="miles-copilot-copy">
              <span class="miles-copilot-title">Co-Pilot ${escapeHtml(brand.mascotName || 'Miles')} · Window Seat (#663122)</span>
              <p class="family-note-quote">“${escapeHtml(brand.familyBannerNote || liveStatus.mood)}”</p>
            </div>
          </div>
        </div>
      </div>

      <!-- INTERACTIVE ATLAS & ROUTE HISTORY -->
      <div class="atlas-layout">
        <div class="paper-card map-frame-card">
          <div class="map-toolbar">
            <div class="pill-group" role="group" aria-label="Map layer filter">
              <button type="button" class="filter-pill ${this.mapFilter === 'all' ? 'is-active' : ''}" id="map-filter-all" data-map-filter="all">All Routes (${publicRoutes.length})</button>
              <button type="button" class="filter-pill ${this.mapFilter === 'active' ? 'is-active' : ''}" id="map-filter-active" data-map-filter="active">Active Run</button>
              <button type="button" class="filter-pill ${this.mapFilter === 'vlogs' ? 'is-active' : ''}" id="map-filter-vlogs" data-map-filter="vlogs">Vlog Stops (${sortedPosts.length})</button>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-sm" id="btn-center-rig">Center on Rig</button>
              <button type="button" class="btn btn-sm btn-amber" id="btn-replay-trip">Replay Trip</button>
            </div>
          </div>

          <div class="map-container-wrap">
            <div id="family-map" aria-label="Interactive US map showing truck location, trip routes, and vlog stops"></div>
            <div id="replay-hud" class="replay-hud hidden">
              <strong id="replay-hud-text">Replaying route...</strong>
              <button type="button" class="btn btn-sm" id="btn-stop-replay">Stop</button>
            </div>
          </div>

          <div class="map-legend-row">
            <span class="legend-item"><span class="legend-dot" style="background:#C97316;"></span> Live Rig / Active Run</span>
            <span class="legend-item"><span class="legend-dot" style="background:#1D4B3B;"></span> Completed OTR Lanes</span>
            <span class="legend-item"><span class="legend-dot" style="background:#1D4B3B; border:2px solid #FCF9F3; box-shadow:0 0 0 1px #1D4B3B;"></span> Vlog Story Pins</span>
            <span class="legend-item"><strong>P</strong> Prime Inc. Terminal</span>
          </div>
        </div>

        <aside class="paper-card route-sidebar">
          <div class="section-header" style="margin-bottom:0;">
            <div>
              <h2 class="section-title" style="font-size:1.1rem;">Recent Trip History</h2>
              <p class="section-sub">Click any run to zoom &amp; replay</p>
            </div>
            <span class="stamp-badge stamp-sand">${publicRoutes.length} trips</span>
          </div>
          <div class="route-list" id="public-route-list">
            ${[...publicRoutes]
              .reverse()
              .map(
                (r) => `
              <button type="button" class="route-item ${this.selectedRouteId === r.id ? 'is-selected' : ''}" data-route-id="${escapeHtml(r.id)}">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                  <span class="route-item-lane">${escapeHtml(r.origin.split(',')[0])} &rarr; ${escapeHtml(r.destination.split(',')[0])}</span>
                  <span class="stamp-badge ${r.status === 'In Transit' ? 'stamp-amber' : 'stamp-pine'}" style="font-size:0.68rem; padding:2px 7px;">${escapeHtml(r.status)}</span>
                </div>
                <div class="route-item-meta">
                  <span>${escapeHtml(r.commodity)} (${escapeHtml(r.reeferTempF)}°F)</span>
                  <span class="mono">${Number(r.totalMiles).toLocaleString()} mi</span>
                </div>
              </button>
            `
              )
              .join('')}
          </div>
        </aside>
      </div>

      <!-- LOWER 48 STATES PASSPORT -->
      <section class="paper-card states-passport" aria-label="States Driven Tracker">
        <div class="section-header" style="margin-bottom:8px;">
          <div>
            <h2 class="section-title">Lower-48 States Driven Passport</h2>
            <p class="section-sub">Collecting every lower-48 state stamp in Unit #663122 with Co-Pilot Miles</p>
          </div>
          <span class="stamp-badge stamp-pine mono">${statesVisited.length} / 48 States</span>
        </div>
        <div class="state-grid">
          ${LOWER_48_STATES.map(
            (st) =>
              `<div class="state-stamp ${statesVisited.includes(st) ? 'is-visited' : ''}" title="${st}">${st}</div>`
          ).join('')}
        </div>
      </section>

      <!-- ROAD LOG: BLOG & VLOG STORIES -->
      <section aria-label="Road Log Blog and Vlog">
        <div class="section-header">
          <div>
            <h2 class="section-title">Mile Monkey Road Log &amp; Postcards</h2>
            <p class="section-sub">Stories, diner discoveries, mountain passes, and cab vlogs for family &amp; friends</p>
          </div>
          ${
            isOwner
              ? `<button type="button" class="btn btn-primary" id="btn-open-vlog-studio">+ New AI Vlog / Post</button>`
              : ''
          }
        </div>

        <div class="vlog-controls">
          <div class="pill-group" role="group" aria-label="Story tag filter">
            ${tagsList
              .map(
                (t) =>
                  `<button type="button" class="filter-pill ${this.selectedTag === t ? 'is-active' : ''}" data-vlog-tag="${escapeHtml(t)}">${escapeHtml(t)}</button>`
              )
              .join('')}
          </div>
          <input type="search" class="search-input" id="vlog-search-input" placeholder="Search places, cargo, stories..." value="${escapeHtml(this.searchQuery)}" />
        </div>

        ${
          featuredPost && this.selectedTag === 'All' && !this.searchQuery
            ? this.renderFeaturedPost(featuredPost)
            : ''
        }

        <div class="vlog-grid" id="vlog-cards-grid">
          ${
            filteredPosts.length
              ? filteredPosts.map((p) => this.renderPostCard(p)).join('')
              : `<div class="paper-card"><p style="margin:0; color:var(--ink-muted);">No road stories match that filter yet.</p></div>`
          }
        </div>
      </section>
    `;

    this.bindEvents();
    this.initOrRefreshMap();
  }

  renderFeaturedPost(post) {
    const reactions = post.reactions || { heart: 0, truck: 0, coffee: 0, wave: 0 };
    const commentCount = Array.isArray(post.comments) ? post.comments.length : 0;
    return `
      <article class="paper-card vlog-featured-card">
        <div class="vlog-featured-img-wrap">
          <img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(post.title)}" class="vlog-featured-img" />
        </div>
        <div class="vlog-featured-body">
          <div>
            <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:8px;">
              <span class="stamp-badge stamp-amber">Latest Dispatch</span>
              <span class="stamp-badge stamp-sand">${escapeHtml(post.locationName)}</span>
              <span class="mono" style="font-size:0.78rem; color:var(--ink-muted);">${escapeHtml(formatShortDate(post.date))}</span>
            </div>
            <h3 class="vlog-card-title" style="font-size:1.55rem; margin-bottom:8px;" data-open-post="${escapeHtml(post.id)}">${escapeHtml(post.title)}</h3>
            <p style="margin:0 0 10px; color:var(--ink-secondary);">${escapeHtml(post.summary)}</p>
            <div style="font-size:0.82rem; color:var(--ink-muted);">
              <strong>Cargo:</strong> ${escapeHtml(post.cargoSnapshot)} · <strong>Soundtrack:</strong> ${escapeHtml(post.soundtrack)}
            </div>
          </div>

          <div class="vlog-card-footer">
            ${this.renderReactionButtons(post.id, reactions)}
            <div style="display:flex; gap:8px; align-items:center;">
              <button type="button" class="btn btn-sm btn-primary" data-open-post="${escapeHtml(post.id)}">Read &amp; Guestbook (${commentCount})</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  renderPostCard(post) {
    const reactions = post.reactions || { heart: 0, truck: 0, coffee: 0, wave: 0 };
    const commentCount = Array.isArray(post.comments) ? post.comments.length : 0;
    return `
      <article class="paper-card vlog-card">
        <div class="vlog-card-media">
          <img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(post.title)}" style="object-position:${escapeHtml(post.imagePosition || 'center center')};" />
          <span class="vlog-card-location-tag">${escapeHtml(post.locationName)}</span>
        </div>
        <div class="vlog-card-content">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:0.76rem; color:var(--ink-muted);">
            <span>${(post.tags || []).map((t) => `#${escapeHtml(t)}`).join(' ')}</span>
            <span class="mono">${escapeHtml(formatShortDate(post.date))}</span>
          </div>
          <h3 class="vlog-card-title" data-open-post="${escapeHtml(post.id)}">${escapeHtml(post.title)}</h3>
          <p class="vlog-card-summary">${escapeHtml(post.summary)}</p>
          <div style="font-size:0.77rem; color:var(--ink-muted);">${escapeHtml(post.cargoSnapshot)}</div>
          <div class="vlog-card-footer">
            ${this.renderReactionButtons(post.id, reactions)}
            <button type="button" class="btn btn-sm" data-open-post="${escapeHtml(post.id)}">Read (${commentCount})</button>
          </div>
        </div>
      </article>
    `;
  }

  renderReactionButtons(postId, r) {
    return `
      <div class="reaction-bar">
        <button type="button" class="reaction-btn" data-react-id="${escapeHtml(postId)}" data-react-key="heart" title="Send Love">&#10084;&#65039; <span>${r.heart || 0}</span></button>
        <button type="button" class="reaction-btn" data-react-id="${escapeHtml(postId)}" data-react-key="truck" title="Air Horn Honk!">&#128666; <span>${r.truck || 0}</span></button>
        <button type="button" class="reaction-btn" data-react-id="${escapeHtml(postId)}" data-react-key="coffee" title="Buy a Road Coffee">&#9749; <span>${r.coffee || 0}</span></button>
        <button type="button" class="reaction-btn" data-react-id="${escapeHtml(postId)}" data-react-key="wave" title="Wave Hello">&#128075; <span>${r.wave || 0}</span></button>
      </div>
    `;
  }

  bindEvents() {
    this.container.querySelectorAll('[data-map-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mapFilter = btn.dataset.mapFilter;
        this.render();
      });
    });

    this.container.querySelectorAll('[data-route-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedRouteId = btn.dataset.routeId;
        this.container.querySelectorAll('[data-route-id]').forEach((el) => {
          el.classList.toggle('is-selected', el.dataset.routeId === this.selectedRouteId);
        });
        const route = this.feed.publicRoutes.find((r) => r.id === this.selectedRouteId);
        if (route && this.map && route.waypoints?.length) {
          const bounds = window.L.latLngBounds(route.waypoints.map((w) => [w.lat, w.lng]));
          this.map.fitBounds(bounds, { padding: [36, 36] });
        }
      });
    });

    this.container.querySelectorAll('[data-vlog-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedTag = btn.dataset.vlogTag;
        this.render();
      });
    });

    const searchInput = document.getElementById('vlog-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        const grid = document.getElementById('vlog-cards-grid');
        if (grid) {
          const q = this.searchQuery.trim().toLowerCase();
          const posts = (this.feed.vlogPosts || []).filter((p) => {
            const tagOk = this.selectedTag === 'All' || (p.tags || []).includes(this.selectedTag);
            const searchOk =
              !q ||
              p.title.toLowerCase().includes(q) ||
              p.locationName.toLowerCase().includes(q) ||
              p.summary.toLowerCase().includes(q);
            return tagOk && searchOk;
          });
          grid.innerHTML = posts.length
            ? posts.map((p) => this.renderPostCard(p)).join('')
            : `<div class="paper-card"><p style="margin:0; color:var(--ink-muted);">No matching stories.</p></div>`;
          this.bindDynamicPostEvents();
        }
      });
    }

    document.getElementById('btn-center-rig')?.addEventListener('click', () => {
      if (this.map && this.feed?.liveStatus) {
        this.map.setView([this.feed.liveStatus.lat, this.feed.liveStatus.lng], 6, { animate: true });
      }
    });

    document.getElementById('btn-replay-trip')?.addEventListener('click', () => this.startReplay());
    document.getElementById('btn-stop-replay')?.addEventListener('click', () => this.stopReplay());
    document.getElementById('btn-open-checkin')?.addEventListener('click', () => this.openCheckInModal());
    document.getElementById('btn-open-vlog-studio')?.addEventListener('click', () => this.openVlogStudioModal());
    document.getElementById('btn-view-miles')?.addEventListener('click', () => {
      const milesPost =
        this.feed.vlogPosts.find((p) => p.imageUrl === '/images/miles_mascot.jpg' || p.id === 'vlog-5') ||
        this.feed.vlogPosts[0];
      if (milesPost) this.openReaderModal(milesPost);
    });

    this.bindDynamicPostEvents();
  }

  bindDynamicPostEvents() {
    this.container.querySelectorAll('[data-react-id]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const postId = btn.dataset.reactId;
        const key = btn.dataset.reactKey;
        const countEl = btn.querySelector('span');
        const prev = Number(countEl.textContent || 0);
        countEl.textContent = String(prev + 1);
        try {
          const res = await apiFetch(`/api/public/vlogs/${encodeURIComponent(postId)}/react`, {
            method: 'POST',
            body: JSON.stringify({ reaction: key }),
          });
          const post = this.feed.vlogPosts.find((p) => p.id === postId);
          if (post && res.reactions) post.reactions = res.reactions;
        } catch {
          countEl.textContent = String(prev);
        }
      });
    });

    this.container.querySelectorAll('[data-open-post]').forEach((el) => {
      el.addEventListener('click', () => {
        const postId = el.dataset.openPost;
        const post = this.feed.vlogPosts.find((p) => p.id === postId);
        if (post) this.openReaderModal(post);
      });
    });
  }

  initOrRefreshMap() {
    if (!window.L) return;
    const mapEl = document.getElementById('family-map');
    if (!mapEl) return;

    if (this.map) {
      this.map.remove();
      this.map = null;
    }

    this.map = window.L.map(mapEl, {
      center: [39.0, -98.5],
      zoom: 4,
      minZoom: 3,
      maxZoom: 14,
      scrollWheelZoom: false,
    });

    attachAtlasTileLayer(this.map);
    this.layerGroup = window.L.layerGroup().addTo(this.map);
    this.drawMapLayers();

    setTimeout(() => {
      this.map?.invalidateSize();
    }, 120);
  }

  invalidateSize() {
    setTimeout(() => {
      this.map?.invalidateSize();
    }, 80);
  }

  drawMapLayers() {
    if (!this.map || !this.layerGroup || !this.feed) return;
    this.layerGroup.clearLayers();
    const L = window.L;
    const { publicRoutes, vlogPosts, liveStatus } = this.feed;

    // Prime Terminal badges
    for (const hub of this.app.hubs || []) {
      if (!hub.primeTerminal) continue;
      const icon = L.divIcon({
        className: '',
        html: `<div class="mm-terminal-pin" title="Prime Inc. Terminal">P</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      L.marker([hub.lat, hub.lng], { icon })
        .bindPopup(`<strong>Prime Inc. Terminal</strong><br/>${escapeHtml(hub.name)}<br/><small>${escapeHtml(hub.highway)}</small>`)
        .addTo(this.layerGroup);
    }

    // Route polylines
    if (this.mapFilter !== 'vlogs') {
      for (const route of publicRoutes) {
        if (this.mapFilter === 'active' && route.status !== 'In Transit') continue;
        const pts = (route.waypoints || []).map((w) => [w.lat, w.lng]);
        if (pts.length < 2) continue;
        const isActive = route.status === 'In Transit';
        const line = L.polyline(pts, {
          color: isActive ? '#C97316' : '#1D4B3B',
          weight: isActive ? 4.5 : 2.6,
          opacity: isActive ? 0.95 : 0.52,
          dashArray: isActive ? '8 7' : null,
        });
        line.bindPopup(`
          <strong>${escapeHtml(route.origin)} &rarr; ${escapeHtml(route.destination)}</strong><br/>
          Status: <b>${escapeHtml(route.status)}</b><br/>
          Freight: ${escapeHtml(route.commodity)} (${escapeHtml(route.reeferTempF)}°F)<br/>
          Distance: ${Number(route.totalMiles).toLocaleString()} mi
        `);
        line.addTo(this.layerGroup);
      }
    }

    // Vlog story pins
    (vlogPosts || []).forEach((post, idx) => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="mm-vlog-pin">${idx + 1}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });
      const marker = L.marker([post.lat, post.lng], { icon });
      marker.bindPopup(`
        <div style="max-width:220px;">
          <strong>${escapeHtml(post.title)}</strong><br/>
          <small>${escapeHtml(post.locationName)} · ${escapeHtml(formatShortDate(post.date))}</small><br/>
          <button type="button" class="btn btn-sm btn-primary" style="margin-top:6px;" onclick="window.__mmOpenPost('${escapeHtml(post.id)}')">Open Story</button>
        </div>
      `);
      marker.addTo(this.layerGroup);
    });

    window.__mmOpenPost = (id) => {
      const found = this.feed.vlogPosts.find((v) => v.id === id);
      if (found) this.openReaderModal(found);
    };

    // Live Rig marker
    if (liveStatus && Number.isFinite(liveStatus.lat)) {
      const truckIcon = L.divIcon({
        className: '',
        html: `<div class="mm-truck-marker" title="Unit #663122 Live Location">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
        </div>`,
        iconSize: [42, 42],
        iconAnchor: [21, 21],
      });
      L.marker([liveStatus.lat, liveStatus.lng], { icon: truckIcon, zIndexOffset: 900 })
        .bindPopup(`
          <strong>Mile Monkey #663122 · Co-Pilot Miles · ${escapeHtml(liveStatus.statusBadge)}</strong><br/>
          ${escapeHtml(liveStatus.cityState)} (${escapeHtml(liveStatus.highway)})<br/>
          Freight: ${escapeHtml(liveStatus.cargo)} @ ${escapeHtml(liveStatus.reeferTempF)}°F
        `)
        .addTo(this.layerGroup);
    }
  }

  startReplay() {
    this.stopReplay();
    if (!this.map || !this.feed?.publicRoutes?.length) return;
    const route =
      (this.selectedRouteId && this.feed.publicRoutes.find((r) => r.id === this.selectedRouteId)) ||
      this.feed.publicRoutes.find((r) => r.status === 'In Transit') ||
      this.feed.publicRoutes[this.feed.publicRoutes.length - 1];

    const pts = (route.waypoints || []).map((w) => [w.lat, w.lng]);
    if (pts.length < 2) return;

    const bounds = window.L.latLngBounds(pts);
    this.map.fitBounds(bounds, { padding: [40, 40] });

    const steps = [];
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i];
      const b = pts[i + 1];
      for (let s = 0; s < 22; s += 1) {
        const t = s / 22;
        steps.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    steps.push(pts[pts.length - 1]);

    const icon = window.L.divIcon({
      className: '',
      html: `<div class="mm-truck-marker" style="background:#1D4B3B;">&#128666;</div>`,
      iconSize: [38, 38],
      iconAnchor: [19, 19],
    });
    this.replayMarker = window.L.marker(steps[0], { icon, zIndexOffset: 1000 }).addTo(this.map);

    const hud = document.getElementById('replay-hud');
    const hudText = document.getElementById('replay-hud-text');
    hud?.classList.remove('hidden');

    let idx = 0;
    this.replayTimer = setInterval(() => {
      if (idx >= steps.length) {
        this.stopReplay();
        showToast(`Completed replay: ${route.origin} -> ${route.destination}`);
        return;
      }
      this.replayMarker.setLatLng(steps[idx]);
      const mi = Math.round((idx / (steps.length - 1)) * route.totalMiles);
      if (hudText) {
        hudText.textContent = `${route.origin.split(',')[0]} -> ${route.destination.split(',')[0]} · Mile ${mi.toLocaleString()} / ${route.totalMiles.toLocaleString()}`;
      }
      idx += 1;
    }, 80);
  }

  stopReplay() {
    if (this.replayTimer) {
      clearInterval(this.replayTimer);
      this.replayTimer = null;
    }
    if (this.replayMarker && this.map) {
      this.map.removeLayer(this.replayMarker);
      this.replayMarker = null;
    }
    document.getElementById('replay-hud')?.classList.add('hidden');
  }

  openReaderModal(post) {
    const comments = Array.isArray(post.comments) ? post.comments : [];
    const videoSection = post.videoUrl
      ? `<div style="margin:12px 0; padding:10px 12px; background:var(--amber-soft); border-radius:var(--radius-sm);">
           <strong>Video Vlog Clip:</strong> <a href="${escapeHtml(post.videoUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(post.videoUrl)}</a>
         </div>`
      : '';

    openModal(`
      <div class="modal-header">
        <div>
          <span class="stamp-badge stamp-sand">${escapeHtml(post.locationName)} · ${escapeHtml(post.highway)}</span>
          <h2 class="modal-title" style="margin-top:6px;">${escapeHtml(post.title)}</h2>
          <p style="margin:4px 0 0; font-size:0.84rem; color:var(--ink-muted);">${escapeHtml(formatShortDate(post.date))} · ${escapeHtml(post.cargoSnapshot)} · Soundtrack: ${escapeHtml(post.soundtrack)}</p>
        </div>
        <button type="button" class="modal-close-btn" id="btn-close-modal" aria-label="Close modal">&times;</button>
      </div>

      <img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(post.title)}" class="reader-hero-img ${post.isPortrait || post.imageUrl === '/images/miles_mascot.jpg' ? 'is-portrait' : ''}" />
      ${
        post.vlogHook
          ? `<p style="padding:10px 14px; background:var(--pine-soft); border-radius:var(--radius-sm); font-size:0.88rem; margin:0 0 12px;"><strong>Vlog Cam Intro:</strong> ${escapeHtml(post.vlogHook)}</p>`
          : ''
      }
      ${videoSection}
      <div class="reader-story-text">${escapeHtml(post.body)}</div>

      <div style="margin-top:22px; padding-top:16px; border-top:1px solid var(--border-hairline);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <h3 style="margin:0; font-family:var(--font-display);">Family &amp; Friends Guestbook (${comments.length})</h3>
          ${
            this.app.canEdit()
              ? `<button type="button" class="btn btn-sm btn-danger-outline" id="btn-delete-post" data-id="${escapeHtml(post.id)}">Delete Story</button>`
              : ''
          }
        </div>

        <form id="guestbook-form" style="margin-top:12px; display:grid; gap:10px;">
          <div class="form-grid-2">
            <div class="field-group">
              <label for="gb-author">Your Name</label>
              <input id="gb-author" type="text" required placeholder="e.g. Mom, Uncle Dan, Sarah" maxlength="60" />
            </div>
            <div class="field-group">
              <label for="gb-note">Leave a Road Note</label>
              <input id="gb-note" type="text" required placeholder="Say hi or drop a diner tip!" maxlength="400" />
            </div>
          </div>
          <div>
            <button type="submit" class="btn btn-primary btn-sm" id="btn-submit-guestbook">Post Note to Guestbook</button>
          </div>
        </form>

        <div class="comment-list" id="modal-comment-list">
          ${
            comments.length
              ? comments
                  .map(
                    (c) => `
                  <div class="comment-item">
                    <div style="display:flex; justify-content:space-between; font-size:0.78rem; color:var(--ink-muted);">
                      <strong>${escapeHtml(c.author)}</strong>
                      <span>${escapeHtml(formatDateTime(c.createdAt))}</span>
                    </div>
                    <p style="margin:4px 0 0; font-size:0.9rem;">${escapeHtml(c.text)}</p>
                  </div>
                `
                  )
                  .join('')
              : `<p style="color:var(--ink-muted); font-size:0.86rem;">Be the first to sign this stop's guestbook!</p>`
          }
        </div>
      </div>
    `);

    document.getElementById('btn-close-modal')?.addEventListener('click', closeModal);

    document.getElementById('btn-delete-post')?.addEventListener('click', async () => {
      await apiFetch(`/api/owner/vlogs/${encodeURIComponent(post.id)}`, { method: 'DELETE' });
      closeModal();
      showToast('Story deleted from road log.');
      await this.loadAndRender();
    });

    document.getElementById('guestbook-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const author = document.getElementById('gb-author').value.trim();
      const text = document.getElementById('gb-note').value.trim();
      if (!author || !text) return;
      const res = await apiFetch(`/api/public/vlogs/${encodeURIComponent(post.id)}/comments`, {
        method: 'POST',
        body: JSON.stringify({ author, text }),
      });
      post.comments = post.comments || [];
      post.comments.push(res.comment);
      showToast('Guestbook note posted!');
      this.openReaderModal(post);
      this.render();
    });
  }

  openCheckInModal() {
    const ls = this.feed.liveStatus;
    openModal(`
      <div class="modal-header">
        <div>
          <h2 class="modal-title">Update Live Rig Location</h2>
          <p class="section-sub">Update the family tracker pin &amp; live cargo status</p>
        </div>
        <button type="button" class="modal-close-btn" id="btn-close-modal">&times;</button>
      </div>
      <form id="checkin-form" style="display:grid; gap:12px;">
        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-amber" id="btn-use-gps">Use Current Browser GPS</button>
          <span id="gps-status-msg" style="font-size:0.8rem; color:var(--ink-muted);">Or type any US freight city below</span>
        </div>
        <div class="form-grid-2">
          <div class="field-group">
            <label for="ci-city">City &amp; State</label>
            <input id="ci-city" list="us-hubs-datalist" required value="${escapeHtml(ls.cityState)}" />
          </div>
          <div class="field-group">
            <label for="ci-status">Status Badge</label>
            <select id="ci-status">
              <option ${ls.statusBadge === 'Rolling West' ? 'selected' : ''}>Rolling West</option>
              <option ${ls.statusBadge === 'Rolling East' ? 'selected' : ''}>Rolling East</option>
              <option ${ls.statusBadge === 'On 10-Hr Sleeper' ? 'selected' : ''}>On 10-Hr Sleeper</option>
              <option ${ls.statusBadge === 'At Shipper / Dock' ? 'selected' : ''}>At Shipper / Dock</option>
              <option ${ls.statusBadge === 'Fuel & Coffee Stop' ? 'selected' : ''}>Fuel &amp; Coffee Stop</option>
            </select>
          </div>
          <div class="field-group">
            <label for="ci-highway">Highway &amp; Milepost</label>
            <input id="ci-highway" value="${escapeHtml(ls.highway)}" />
          </div>
          <div class="field-group">
            <label for="ci-eta">ETA Text</label>
            <input id="ci-eta" value="${escapeHtml(ls.etaText)}" />
          </div>
          <div class="field-group">
            <label for="ci-cargo">Cargo</label>
            <input id="ci-cargo" value="${escapeHtml(ls.cargo)}" />
          </div>
          <div class="field-group">
            <label for="ci-temp">Reefer Temp (°F)</label>
            <input id="ci-temp" type="number" value="${escapeHtml(ls.reeferTempF)}" />
          </div>
        </div>
        <div class="field-group">
          <label for="ci-note">Family Banner Note</label>
          <textarea id="ci-note" rows="2">${escapeHtml(this.feed.brand.familyBannerNote || '')}</textarea>
        </div>
        <input type="hidden" id="ci-lat" value="" />
        <input type="hidden" id="ci-lng" value="" />
        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button type="button" class="btn" id="btn-cancel-checkin">Cancel</button>
          <button type="submit" class="btn btn-primary" id="btn-save-checkin">Save Check-In</button>
        </div>
      </form>
    `);

    document.getElementById('btn-close-modal')?.addEventListener('click', closeModal);
    document.getElementById('btn-cancel-checkin')?.addEventListener('click', closeModal);

    document.getElementById('btn-use-gps')?.addEventListener('click', () => {
      const msg = document.getElementById('gps-status-msg');
      if (!navigator.geolocation) {
        msg.textContent = 'Geolocation unavailable in this browser.';
        return;
      }
      msg.textContent = 'Detecting GPS coordinates...';
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          document.getElementById('ci-lat').value = pos.coords.latitude.toFixed(4);
          document.getElementById('ci-lng').value = pos.coords.longitude.toFixed(4);
          msg.textContent = `GPS locked: ${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)}`;
        },
        () => {
          msg.textContent = 'GPS permission declined — pick a city instead.';
        }
      );
    });

    document.getElementById('checkin-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const latRaw = document.getElementById('ci-lat').value;
      const lngRaw = document.getElementById('ci-lng').value;
      const payload = {
        cityState: document.getElementById('ci-city').value.trim(),
        statusBadge: document.getElementById('ci-status').value,
        highway: document.getElementById('ci-highway').value.trim(),
        etaText: document.getElementById('ci-eta').value.trim(),
        cargo: document.getElementById('ci-cargo').value.trim(),
        reeferTempF: Number(document.getElementById('ci-temp').value),
        familyBannerNote: document.getElementById('ci-note').value.trim(),
      };
      if (latRaw && lngRaw) {
        payload.lat = Number(latRaw);
        payload.lng = Number(lngRaw);
      }
      await apiFetch('/api/owner/location', { method: 'PUT', body: JSON.stringify(payload) });
      closeModal();
      showToast('Live location check-in updated!');
      await this.loadAndRender();
    });
  }

  openVlogStudioModal() {
    const ls = this.feed.liveStatus;
    openModal(`
      <div class="modal-header">
        <div>
          <h2 class="modal-title">AI Road Vlog &amp; Blog Studio</h2>
          <p class="section-sub">Turn quick cab voice-notes into a polished postcard story for family &amp; friends</p>
        </div>
        <button type="button" class="modal-close-btn" id="btn-close-modal">&times;</button>
      </div>

      <form id="vlog-studio-form" style="display:grid; gap:12px;">
        <div class="form-grid-2">
          <div class="field-group">
            <label for="vs-loc">Stop / City</label>
            <input id="vs-loc" list="us-hubs-datalist" value="${escapeHtml(ls.cityState)}" required />
          </div>
          <div class="field-group">
            <label for="vs-highway">Highway / Milepost</label>
            <input id="vs-highway" value="${escapeHtml(ls.highway)}" />
          </div>
          <div class="field-group">
            <label for="vs-cargo">Cargo &amp; Temp</label>
            <input id="vs-cargo" value="${escapeHtml(ls.cargo)}" />
          </div>
          <div class="field-group">
            <label for="vs-tone">Story Tone</label>
            <select id="vs-tone">
              <option>Warm Family Postcard</option>
              <option>Fun Road-Trip Vlog Script</option>
              <option>Reefer Behind-the-Scenes</option>
            </select>
          </div>
        </div>

        <div class="field-group">
          <label for="vs-notes">Rough Cab Notes (what happened today?)</label>
          <textarea id="vs-notes" rows="3" placeholder="e.g. Pulled up I-40 into Flagstaff at sunset, red mesas looked unreal, grabbed a hot coffee and pre-tripped the cheese load for tomorrow's run into California."></textarea>
        </div>

        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <button type="button" class="btn btn-amber" id="btn-ai-draft-vlog">Draft Story with AI</button>
          <span id="vs-ai-status" style="font-size:0.8rem; color:var(--ink-muted);">AI will draft headline, summary, story &amp; vlog hook</span>
        </div>

        <hr style="border:none; border-top:1px solid var(--border-hairline); margin:4px 0;" />

        <div class="field-group">
          <label for="vs-title">Post Title</label>
          <input id="vs-title" required placeholder="Headline appears here after AI draft (or type your own)" />
        </div>
        <div class="field-group">
          <label for="vs-body">Story Body</label>
          <textarea id="vs-body" rows="5" required placeholder="Story text..."></textarea>
        </div>
        <div class="form-grid-2">
          <div class="field-group">
            <label for="vs-image">Cover Photo</label>
            <select id="vs-image">
              ${VLOG_IMAGE_CHOICES.map((c) => `<option value="${c.value}">${escapeHtml(c.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field-group">
            <label for="vs-video">Optional YouTube / Vlog URL</label>
            <input id="vs-video" type="url" placeholder="https://youtube.com/..." />
          </div>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button type="button" class="btn" id="btn-cancel-vlog">Cancel</button>
          <button type="submit" class="btn btn-primary" id="btn-publish-vlog">Publish to Map &amp; Feed</button>
        </div>
      </form>
    `);

    document.getElementById('btn-close-modal')?.addEventListener('click', closeModal);
    document.getElementById('btn-cancel-vlog')?.addEventListener('click', closeModal);

    let generatedMeta = { summary: '', vlogHook: '', tags: ['Scenic'], soundtrack: 'Road Trip Acoustic' };

    document.getElementById('btn-ai-draft-vlog')?.addEventListener('click', async () => {
      const btn = document.getElementById('btn-ai-draft-vlog');
      const status = document.getElementById('vs-ai-status');
      btn.disabled = true;
      status.textContent = 'Drafting story...';
      try {
        const res = await apiFetch('/api/ai/vlog-writer', {
          method: 'POST',
          body: JSON.stringify({
            location: document.getElementById('vs-loc').value,
            highway: document.getElementById('vs-highway').value,
            cargo: document.getElementById('vs-cargo').value,
            tempF: ls.reeferTempF,
            tone: document.getElementById('vs-tone').value,
            notes: document.getElementById('vs-notes').value,
          }),
        });
        document.getElementById('vs-title').value = res.title || '';
        document.getElementById('vs-body').value = res.body || '';
        generatedMeta = {
          summary: res.summary || '',
          vlogHook: res.vlogHook || '',
          tags: res.tags || ['Scenic'],
          soundtrack: res.suggestedSoundtrack || 'Road Trip Acoustic',
        };
        status.textContent = `Draft ready (${res.provider === 'builtin' ? 'Built-in AI' : res.provider}) — review & publish!`;
      } catch (err) {
        status.textContent = err.message;
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById('vlog-studio-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        locationName: document.getElementById('vs-loc').value.trim(),
        highway: document.getElementById('vs-highway').value.trim(),
        cargoSnapshot: document.getElementById('vs-cargo').value.trim(),
        title: document.getElementById('vs-title').value.trim(),
        body: document.getElementById('vs-body').value.trim(),
        summary: generatedMeta.summary,
        vlogHook: generatedMeta.vlogHook,
        tags: generatedMeta.tags,
        soundtrack: generatedMeta.soundtrack,
        imageUrl: document.getElementById('vs-image').value,
        videoUrl: document.getElementById('vs-video').value.trim(),
        featured: true,
      };
      await apiFetch('/api/owner/vlogs', { method: 'POST', body: JSON.stringify(payload) });
      closeModal();
      showToast('New road story published to map & feed!');
      await this.loadAndRender();
    });
  }
}
