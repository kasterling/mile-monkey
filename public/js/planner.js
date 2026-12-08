import {
  apiFetch,
  attachAtlasTileLayer,
  escapeHtml,
  formatDateTime,
  formatMoney,
  showToast,
} from './api.js';

const PRESET_OFFERS = [
  {
    label: 'Green Bay Cheese -> Salinas, CA',
    text: 'Green Bay, WI to Salinas, CA | 2140 mi + 42 mi DH | Linehaul $5840 + FSC $1050 | 36F continuous Wisconsin Cheese | 56h cycle',
  },
  {
    label: 'Amarillo Beef -> Newark, NJ',
    text: 'Amarillo, TX to Newark, NJ | 1780 mi + 85 mi DH | Linehaul $4210 + FSC $760 | 28F continuous Boxed Beef | 38h cycle',
  },
  {
    label: 'Yakima Apples -> Salt Lake, UT',
    text: 'Yakima, WA to Salt Lake City, UT | 690 mi + 22 mi DH | Linehaul $1980 + FSC $340 | 34F continuous Honeycrisp Apples | 44h cycle',
  },
];

export class PlannerView {
  constructor(container, app) {
    this.container = container;
    this.app = app;
    this.ownerState = null;
    this.currentPlan = null;
    this.strategist = null;
    this.miniMap = null;
    this.miniLayer = null;
    this.rawOfferText = PRESET_OFFERS[0].text;
  }

  async loadAndRender() {
    if (!this.currentPlan) {
      this.container.innerHTML = `<div class="paper-card"><p style="margin:0; color:var(--ink-muted);">Building FMCSA HOS &amp; Reefer Trip Planner...</p></div>`;
    }
    this.ownerState = await apiFetch('/api/owner/state');
    if (!this.currentPlan) {
      await this.calculatePlanFromParams({
        origin: 'Green Bay, WI',
        destination: 'Salinas, CA',
        loadedMiles: 2140,
        deadheadMiles: 42,
        grossLinehaul: 5840,
        fuelSurcharge: 1050,
        accessorials: 0,
        commodity: 'Aged Wisconsin Cheddar & Butter',
        reeferTempF: 36,
        reeferMode: 'continuous',
        cruiseMph: 64,
        tractorMpg: this.ownerState.businessProfile.targetMpg || 8.6,
        dieselPrice: 3.82,
        dailyDriveAvail: 11,
        cycleHoursLeft: 56,
      });
    } else {
      this.render();
    }
  }

  async calculatePlanFromParams(params) {
    const calc = await apiFetch('/api/planner/calculate', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    this.currentPlan = calc.plan;
    const strat = await apiFetch('/api/ai/trip-strategist', {
      method: 'POST',
      body: JSON.stringify({
        rawOffer: this.rawOfferText,
        plan: this.currentPlan,
      }),
    });
    this.strategist = strat;
    this.render();
  }

  render() {
    if (!this.currentPlan || !this.ownerState) return;
    const p = this.currentPlan;
    const inp = p.inputs;
    const eco = p.economics;
    const hos = p.hos;
    const savedPlans = this.ownerState.savedPlans || [];

    const gradeClass =
      eco.loadGrade === 'C' ? 'grade-c' : eco.loadGrade === 'PASS' ? 'grade-pass' : '';

    this.container.innerHTML = `
      <div class="planner-layout">
        <!-- LEFT COLUMN: AI OFFER PARSER + TRIP PARAMETERS -->
        <div style="display:flex; flex-direction:column; gap:16px;">
          <section class="paper-card" aria-label="AI Dispatch Offer Parser">
            <h2 class="section-title" style="font-size:1.12rem;">AI Dispatch Offer Quick-Parser</h2>
            <p class="section-sub" style="margin-bottom:10px;">Paste a Prime dispatch load offer or pick a sample lane</p>
            <div class="pill-group" style="margin-bottom:10px;">
              ${PRESET_OFFERS.map(
                (pr, idx) =>
                  `<button type="button" class="filter-pill" data-offer-preset="${idx}">${escapeHtml(pr.label)}</button>`
              ).join('')}
            </div>
            <div class="field-group">
              <label for="planner-raw-offer">Offer Text</label>
              <textarea id="planner-raw-offer" rows="3">${escapeHtml(this.rawOfferText)}</textarea>
            </div>
            <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-amber" id="btn-parse-offer">Parse &amp; Evaluate with AI</button>
            </div>
          </section>

          <section class="paper-card" aria-label="Trip and HOS Inputs">
            <h2 class="section-title" style="font-size:1.12rem; margin-bottom:12px;">Trip, HOS &amp; Reefer Parameters</h2>
            <form id="planner-calc-form" style="display:grid; gap:10px;">
              <div class="form-grid-2">
                <div class="field-group">
                  <label for="tp-origin">Origin</label>
                  <input id="tp-origin" list="us-hubs-datalist" value="${escapeHtml(inp.origin)}" required />
                </div>
                <div class="field-group">
                  <label for="tp-dest">Destination</label>
                  <input id="tp-dest" list="us-hubs-datalist" value="${escapeHtml(inp.destination)}" required />
                </div>
                <div class="field-group">
                  <label for="tp-loaded">Loaded Mi (auto if 0)</label>
                  <input id="tp-loaded" type="number" min="0" value="${inp.loadedMiles}" />
                </div>
                <div class="field-group">
                  <label for="tp-dh">Deadhead Mi</label>
                  <input id="tp-dh" type="number" min="0" value="${inp.deadheadMiles}" />
                </div>
                <div class="field-group">
                  <label for="tp-lh">Gross Linehaul ($)</label>
                  <input id="tp-lh" type="number" min="0" step="10" value="${inp.grossLinehaul}" />
                </div>
                <div class="field-group">
                  <label for="tp-fsc">Fuel Surcharge ($)</label>
                  <input id="tp-fsc" type="number" min="0" step="10" value="${inp.fuelSurcharge}" />
                </div>
                <div class="field-group">
                  <label for="tp-acc">Accessorials ($)</label>
                  <input id="tp-acc" type="number" min="0" step="10" value="${inp.accessorials}" />
                </div>
                <div class="field-group">
                  <label for="tp-diesel">Diesel ($/gal)</label>
                  <input id="tp-diesel" type="number" min="2" max="7" step="0.01" value="${inp.dieselPrice}" />
                </div>
                <div class="field-group">
                  <label for="tp-mpg">Tractor MPG</label>
                  <input id="tp-mpg" type="number" min="5" max="12" step="0.1" value="${inp.tractorMpg}" />
                </div>
                <div class="field-group">
                  <label for="tp-mph">Cruise Speed (MPH)</label>
                  <input id="tp-mph" type="number" min="52" max="72" value="${inp.cruiseMph}" />
                </div>
                <div class="field-group">
                  <label for="tp-temp">Reefer Temp (°F)</label>
                  <input id="tp-temp" type="number" min="-30" max="65" value="${inp.reeferTempF}" />
                </div>
                <div class="field-group">
                  <label for="tp-rmode">Reefer Mode</label>
                  <select id="tp-rmode">
                    <option value="continuous" ${inp.reeferMode === 'continuous' ? 'selected' : ''}>Continuous</option>
                    <option value="cycle" ${inp.reeferMode === 'cycle' ? 'selected' : ''}>Cycle-Sentry</option>
                  </select>
                </div>
                <div class="field-group">
                  <label for="tp-daily">Daily Drive Hrs Avail</label>
                  <input id="tp-daily" type="number" min="2" max="11" step="0.5" value="${inp.dailyDriveAvail}" />
                </div>
                <div class="field-group">
                  <label for="tp-cycle">70-Hr Cycle Left</label>
                  <input id="tp-cycle" type="number" min="1" max="70" step="0.5" value="${inp.cycleHoursLeft}" />
                </div>
              </div>
              <div class="field-group">
                <label for="tp-commodity">Commodity</label>
                <input id="tp-commodity" value="${escapeHtml(inp.commodity)}" />
              </div>
              <button type="submit" class="btn btn-primary" id="btn-calculate-trip">Calculate HOS &amp; Profit</button>
            </form>
          </section>

          <section class="paper-card" aria-label="Saved Trip Plans">
            <h2 class="section-title" style="font-size:1.05rem; margin-bottom:10px;">Saved Plans (${savedPlans.length})</h2>
            <div class="saved-plans-list">
              ${
                savedPlans.length
                  ? savedPlans
                      .map(
                        (sp) => `
                      <div class="saved-plan-row">
                        <div style="min-width:0;">
                          <div style="font-weight:700; font-size:0.84rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(sp.name)}</div>
                          <div class="mono" style="font-size:0.75rem; color:var(--ink-muted);">Grade ${escapeHtml(sp.plan?.economics?.loadGrade || 'A')} · ${formatMoney(sp.plan?.economics?.netProfit || 0)}</div>
                        </div>
                        <div style="display:flex; gap:6px;">
                          <button type="button" class="btn btn-sm" data-load-saved-plan="${escapeHtml(sp.id)}">Load</button>
                          <button type="button" class="btn btn-sm btn-ghost" data-del-saved-plan="${escapeHtml(sp.id)}">&times;</button>
                        </div>
                      </div>
                    `
                      )
                      .join('')
                  : `<p style="margin:0; font-size:0.84rem; color:var(--ink-muted);">No saved trip blueprints yet.</p>`
              }
            </div>
          </section>
        </div>

        <!-- RIGHT COLUMN: BLUEPRINT, MAP, HOS TIMELINE & AI STRATEGIST -->
        <div class="planner-results-col">
          <!-- SCORECARD -->
          <section class="paper-card">
            <div class="grade-banner">
              <div style="display:flex; align-items:center; gap:14px;">
                <div class="grade-stamp-box ${gradeClass}">
                  <span>Grade</span>
                  <span>${escapeHtml(eco.loadGrade)}</span>
                </div>
                <div>
                  <div style="font-size:0.76rem; font-weight:700; text-transform:uppercase; color:var(--ink-muted);">
                    ${escapeHtml(inp.origin)} &rarr; ${escapeHtml(inp.destination)} · ${inp.totalMiles.toLocaleString()} Total Mi
                  </div>
                  <h2 class="section-title" style="font-size:1.38rem;">Est. Net Profit: ${formatMoney(eco.netProfit)}</h2>
                  <p class="section-sub">ETA: <strong>${escapeHtml(formatDateTime(hos.etaIso))}</strong> (${hos.transitDays} days · ${hos.totalDriveHours}h wheel time)</p>
                </div>
              </div>

              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn btn-sm" id="btn-save-plan">Save Plan</button>
                <button type="button" class="btn btn-sm btn-primary" id="btn-dispatch-load">Dispatch to Active Loads</button>
              </div>
            </div>

            <div class="planner-metrics-strip">
              <div>
                <div class="rig-spec-label">Owner Settlement</div>
                <div class="rig-spec-val mono">${formatMoney(eco.ownerSettlement)} ($${eco.settlementRpm.toFixed(2)}/mi)</div>
              </div>
              <div>
                <div class="rig-spec-label">Net $/Mi &amp; $/Drive-Hr</div>
                <div class="rig-spec-val mono" style="color:var(--pine);">$${eco.netPerMile.toFixed(2)}/mi · $${eco.effectivePerDriveHr.toFixed(0)}/hr</div>
              </div>
              <div>
                <div class="rig-spec-label">Fuel (Tractor + Reefer)</div>
                <div class="rig-spec-val mono">${formatMoney(eco.tractorFuelCost + eco.reeferFuelCost)} (${eco.tractorGallons}+${eco.reeferGallons}g)</div>
              </div>
              <div>
                <div class="rig-spec-label">Pro-Rata Fixed + Tolls</div>
                <div class="rig-spec-val mono">${formatMoney(eco.fixedCostProRata + eco.tollsAndScales)}</div>
              </div>
            </div>
          </section>

          <!-- AI LOAD STRATEGIST -->
          ${this.renderStrategistCard()}

          <!-- MINI CORRIDOR MAP -->
          <section class="paper-card">
            <div class="section-header" style="margin-bottom:10px;">
              <div>
                <h2 class="section-title">Planned Interstate Corridor &amp; Stops</h2>
                <p class="section-sub">States: ${escapeHtml((p.route.statesCrossed || []).join(' · '))}</p>
              </div>
              <span class="stamp-badge stamp-pine">${p.route.recommendedStops.length} Recommended Stops</span>
            </div>
            <div id="planner-map"></div>
          </section>

          <!-- DAY-BY-DAY FMCSA HOS TIMELINE -->
          <section class="paper-card">
            <div class="section-header">
              <div>
                <h2 class="section-title">FMCSA HOS Multi-Day Shift Plan</h2>
                <p class="section-sub">11-hr driving, mandatory 30-min break at 8h, 10-hr sleeper reset &amp; 70-hr/8-day check</p>
              </div>
              ${
                hos.needsRestart
                  ? `<span class="stamp-badge stamp-amber">34-Hr Restart Triggered</span>`
                  : `<span class="stamp-badge stamp-pine">Cycle Cleared</span>`
              }
            </div>
            <div class="hos-timeline">
              ${hos.schedule
                .map(
                  (leg) => `
                <div class="hos-leg ${leg.type === 'restart' ? 'is-restart' : ''}">
                  <span class="hos-day-pill">Day ${leg.day}</span>
                  <div style="flex:1;">
                    <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
                      <strong>${escapeHtml(leg.title)}</strong>
                      <span class="mono" style="font-size:0.78rem; color:var(--ink-muted);">${escapeHtml(formatDateTime(leg.startIso))} &rarr; ${escapeHtml(formatDateTime(leg.endIso))}</span>
                    </div>
                    <p style="margin:4px 0 0; font-size:0.86rem; color:var(--ink-secondary);">${escapeHtml(leg.summary)}</p>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </section>

          <!-- MOUNTAIN PASS & REEFER ADVISORIES -->
          <section class="paper-card">
            <h2 class="section-title" style="margin-bottom:12px;">Corridor Weather, Grade &amp; Reefer Checklist</h2>
            <div class="advisory-list">
              ${(p.route.advisories || [])
                .map(
                  (adv) => `
                <div class="advisory-item ${adv.severity === 'caution' ? 'sev-caution' : ''}">
                  <strong>${escapeHtml(adv.title)}</strong>
                  <p style="margin:4px 0 0; color:var(--ink-secondary);">${escapeHtml(adv.detail)}</p>
                </div>
              `
                )
                .join('')}
            </div>
          </section>
        </div>
      </div>
    `;

    this.initMiniMap();
    this.bindEvents();
  }

  renderStrategistCard() {
    const st = this.strategist;
    if (!st) return '';
    const badgeClass =
      st.verdict === 'STRONG TAKE' || st.verdict === 'GOOD RUN'
        ? 'stamp-pine'
        : st.verdict === 'NEGOTIATE'
          ? 'stamp-amber'
          : 'stamp-terra';

    return `
      <section class="paper-card ai-coach-card" aria-label="AI Load Strategist">
        <div class="section-header" style="margin-bottom:8px;">
          <div>
            <h2 class="section-title">AI Load Strategist Verdict</h2>
            <p class="section-sub">${escapeHtml(st.headline)}</p>
          </div>
          <span class="stamp-badge ${badgeClass}">${escapeHtml(st.verdict)}</span>
        </div>
        <p style="margin:0 0 10px; font-size:0.9rem;">${escapeHtml(st.analysis)}</p>
        <div style="padding:10px 13px; border-radius:var(--radius-sm); background:var(--pine-soft); font-size:0.86rem; margin-bottom:10px;">
          <strong>Rate Guidance:</strong> ${escapeHtml(st.negotiationTarget)}
        </div>
        <ul style="margin:0; padding-left:18px; font-size:0.85rem; color:var(--ink-secondary); display:grid; gap:5px;">
          ${(st.tips || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
        </ul>
      </section>
    `;
  }

  initMiniMap() {
    if (!window.L) return;
    const mapEl = document.getElementById('planner-map');
    if (!mapEl) return;
    if (this.miniMap) {
      this.miniMap.remove();
      this.miniMap = null;
    }

    this.miniMap = window.L.map(mapEl, {
      center: [39, -98],
      zoom: 4,
      scrollWheelZoom: false,
    });
    attachAtlasTileLayer(this.miniMap);
    this.miniLayer = window.L.layerGroup().addTo(this.miniMap);

    const pts = (this.currentPlan.route.waypoints || []).map((w) => [w.lat, w.lng]);
    if (pts.length >= 2) {
      window.L.polyline(pts, { color: '#1D4B3B', weight: 4, opacity: 0.9 }).addTo(this.miniLayer);
      this.miniMap.fitBounds(window.L.latLngBounds(pts), { padding: [32, 32] });

      const originPt = pts[0];
      const destPt = pts[pts.length - 1];
      window.L.circleMarker(originPt, { radius: 7, color: '#FCF9F3', fillColor: '#1D4B3B', fillOpacity: 1, weight: 2 })
        .bindPopup(`Origin: ${escapeHtml(this.currentPlan.inputs.origin)}`)
        .addTo(this.miniLayer);
      window.L.circleMarker(destPt, { radius: 7, color: '#FCF9F3', fillColor: '#C97316', fillOpacity: 1, weight: 2 })
        .bindPopup(`Destination: ${escapeHtml(this.currentPlan.inputs.destination)}`)
        .addTo(this.miniLayer);
    }

    for (const stop of this.currentPlan.route.recommendedStops || []) {
      window.L.circleMarker([stop.lat, stop.lng], {
        radius: 5,
        color: '#1D4B3B',
        fillColor: '#FCF9F3',
        fillOpacity: 1,
        weight: 2,
      })
        .bindPopup(`<strong>${escapeHtml(stop.label)}</strong><br/>Mile ~${stop.mileMarker} · ${escapeHtml(stop.type)}`)
        .addTo(this.miniLayer);
    }

    setTimeout(() => {
      this.miniMap?.invalidateSize();
    }, 100);
  }

  invalidateSize() {
    setTimeout(() => {
      this.miniMap?.invalidateSize();
    }, 80);
  }

  readFormParams() {
    return {
      origin: document.getElementById('tp-origin').value.trim(),
      destination: document.getElementById('tp-dest').value.trim(),
      loadedMiles: Number(document.getElementById('tp-loaded').value) || null,
      deadheadMiles: Number(document.getElementById('tp-dh').value) || 0,
      grossLinehaul: Number(document.getElementById('tp-lh').value) || 0,
      fuelSurcharge: Number(document.getElementById('tp-fsc').value) || 0,
      accessorials: Number(document.getElementById('tp-acc').value) || 0,
      dieselPrice: Number(document.getElementById('tp-diesel').value) || 3.82,
      tractorMpg: Number(document.getElementById('tp-mpg').value) || 8.5,
      cruiseMph: Number(document.getElementById('tp-mph').value) || 64,
      reeferTempF: Number(document.getElementById('tp-temp').value),
      reeferMode: document.getElementById('tp-rmode').value,
      dailyDriveAvail: Number(document.getElementById('tp-daily').value) || 11,
      cycleHoursLeft: Number(document.getElementById('tp-cycle').value) || 55,
      commodity: document.getElementById('tp-commodity').value.trim(),
    };
  }

  bindEvents() {
    this.container.querySelectorAll('[data-offer-preset]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const preset = PRESET_OFFERS[Number(btn.dataset.offerPreset)];
        if (!preset) return;
        this.rawOfferText = preset.text;
        const ta = document.getElementById('planner-raw-offer');
        if (ta) ta.value = preset.text;
        await this.handleParseAndRun(preset.text);
      });
    });

    document.getElementById('btn-parse-offer')?.addEventListener('click', async () => {
      const text = document.getElementById('planner-raw-offer')?.value || '';
      this.rawOfferText = text;
      await this.handleParseAndRun(text);
    });

    document.getElementById('planner-calc-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.calculatePlanFromParams(this.readFormParams());
    });

    document.getElementById('btn-save-plan')?.addEventListener('click', async () => {
      await apiFetch('/api/owner/plans', {
        method: 'POST',
        body: JSON.stringify({ plan: this.currentPlan }),
      });
      showToast('Trip blueprint saved.');
      this.ownerState = await apiFetch('/api/owner/state');
      this.render();
    });

    document.getElementById('btn-dispatch-load')?.addEventListener('click', async () => {
      const inp = this.currentPlan.inputs;
      const eco = this.currentPlan.economics;
      await apiFetch('/api/owner/loads', {
        method: 'POST',
        body: JSON.stringify({
          weekLabel: 'W5',
          date: new Date().toISOString().slice(0, 10),
          origin: inp.origin,
          destination: inp.destination,
          loadedMiles: inp.loadedMiles,
          deadheadMiles: inp.deadheadMiles,
          grossLinehaul: inp.grossLinehaul,
          fuelSurcharge: inp.fuelSurcharge,
          accessorials: inp.accessorials,
          tractorFuelCost: eco.tractorFuelCost,
          reeferFuelCost: eco.reeferFuelCost,
          tollsAndScales: eco.tollsAndScales,
          mpg: inp.tractorMpg,
          commodity: inp.commodity,
          reeferTempF: inp.reeferTempF,
          status: 'In Transit',
        }),
      });
      await apiFetch('/api/owner/location', {
        method: 'PUT',
        body: JSON.stringify({
          cityState: inp.origin,
          statusBadge: 'Dispatched & Rolling',
          heading: `Headed to ${inp.destination}`,
          cargo: inp.commodity,
          reeferTempF: inp.reeferTempF,
        }),
      });
      showToast('Dispatched to Active Loads & updated Family Tracker!');
      this.app.refreshAllAfterMutation();
    });

    this.container.querySelectorAll('[data-load-saved-plan]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const sp = this.ownerState.savedPlans.find((x) => x.id === btn.dataset.loadSavedPlan);
        if (!sp) return;
        this.currentPlan = sp.plan;
        const strat = await apiFetch('/api/ai/trip-strategist', {
          method: 'POST',
          body: JSON.stringify({ plan: this.currentPlan }),
        });
        this.strategist = strat;
        this.render();
      });
    });

    this.container.querySelectorAll('[data-del-saved-plan]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await apiFetch(`/api/owner/plans/${encodeURIComponent(btn.dataset.delSavedPlan)}`, { method: 'DELETE' });
        this.ownerState = await apiFetch('/api/owner/state');
        this.render();
      });
    });
  }

  async handleParseAndRun(rawText) {
    try {
      const res = await apiFetch('/api/planner/parse', {
        method: 'POST',
        body: JSON.stringify({ rawText }),
      });
      const base = this.readFormParams();
      const merged = { ...base, ...res.parsed };
      await this.calculatePlanFromParams(merged);
      showToast('Dispatch offer parsed & HOS schedule built!');
    } catch (err) {
      showToast(err.message || 'Unable to parse dispatch offer');
    }
  }
}
