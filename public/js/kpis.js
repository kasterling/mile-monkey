import {
  apiFetch,
  closeModal,
  escapeHtml,
  formatMoney,
  formatShortDate,
  openModal,
  showToast,
} from './api.js';

export class KpiView {
  constructor(container, app) {
    this.container = container;
    this.app = app;
    this.ownerState = null;
    this.coachData = null;
    this.lastQuestion = '';
  }

  async loadAndRender() {
    if (!this.ownerState) {
      this.container.innerHTML = `<div class="paper-card"><p style="margin:0; color:var(--ink-muted);">Loading Mile Monkey LLC KPIs &amp; settlements...</p></div>`;
    }
    this.ownerState = await apiFetch('/api/owner/state');
    this.render();
    if (!this.coachData) {
      this.askCoach('');
    }
  }

  render() {
    if (!this.ownerState) return;
    const { businessProfile, kpis, ai } = this.ownerState;
    const s = kpis.summary;

    this.container.innerHTML = `
      <!-- 6-CARD EXECUTIVE KPI RIBBON -->
      <div class="kpi-ribbon">
        <div class="kpi-tile">
          <div class="kpi-label">Net Business Profit (${s.weekCount} Wks)</div>
          <div class="kpi-value is-positive">${formatMoney(s.netProfit)}</div>
          <div class="kpi-sub">Avg ${formatMoney(s.weeklyAvgNetProfit)}/wk · After fixed &amp; fuel</div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-label">Prime Owner Settlement</div>
          <div class="kpi-value">${formatMoney(s.ownerSettlement)}</div>
          <div class="kpi-sub">${escapeHtml(businessProfile.ownerSplitPct)}% of linehaul + 100% FSC</div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-label">Net $/Mi vs Break-Even</div>
          <div class="kpi-value is-positive">$${s.netPerMile.toFixed(2)}<span style="font-size:0.9rem; font-weight:500;">/mi</span></div>
          <div class="kpi-sub">Settlement $${s.settlementRpm.toFixed(2)} · Break-even $${s.breakEvenCpm.toFixed(2)}</div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-label">Total Miles &amp; Deadhead</div>
          <div class="kpi-value">${s.totalMiles.toLocaleString()}</div>
          <div class="kpi-sub">${s.deadheadPct}% deadhead (${s.deadheadMiles.toLocaleString()} mi empty)</div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-label">Tractor MPG &amp; Fuel/Mi</div>
          <div class="kpi-value">${s.avgMpg.toFixed(2)} <span style="font-size:0.9rem; font-weight:500;">MPG</span></div>
          <div class="kpi-sub">Target ${s.targetMpg} MPG · Burn $${s.fuelCostPerMile.toFixed(2)}/mi</div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-label">On-Time &amp; Tax Reserve</div>
          <div class="kpi-value">${s.onTimePct}%</div>
          <div class="kpi-sub">Set aside ${formatMoney(s.estTaxReserve)} (${businessProfile.taxReservePct}%)</div>
        </div>
      </div>

      <!-- CHARTS ROW -->
      <div class="kpi-charts-grid">
        <div class="paper-card">
          <div class="section-header">
            <div>
              <h2 class="section-title">Weekly Settlement vs. Cost &amp; Net Profit</h2>
              <p class="section-sub">Hover any week bar for exact settlement, operating cost &amp; MPG</p>
            </div>
            <div style="display:flex; gap:12px; font-size:0.78rem; color:var(--ink-muted);">
              <span class="legend-item"><span class="legend-dot" style="background:#1D4B3B;"></span> Settlement</span>
              <span class="legend-item"><span class="legend-dot" style="background:#B84B2F;"></span> Op. Cost</span>
              <span class="legend-item"><span class="legend-dot" style="background:#C97316;"></span> Net Profit</span>
            </div>
          </div>
          <div class="chart-host" id="weekly-chart-host"></div>
        </div>

        <div class="paper-card">
          <div class="section-header">
            <div>
              <h2 class="section-title">Where Every Settlement Dollar Goes</h2>
              <p class="section-sub">Tractor diesel, reefer burn, fixed overhead, tax reserve &amp; take-home</p>
            </div>
          </div>
          <div class="chart-host" id="breakdown-chart-host"></div>
          <div class="breakdown-legend">
            ${kpis.costBreakdown
              .map((seg) => {
                const pct = s.ownerSettlement > 0 ? Math.round((seg.amount / s.ownerSettlement) * 100) : 0;
                return `
                  <div class="breakdown-item">
                    <span class="breakdown-label"><span class="legend-dot" style="background:${seg.color};"></span>${escapeHtml(seg.label)}</span>
                    <span class="mono"><strong>${formatMoney(seg.amount)}</strong> (${pct}%)</span>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>

      <!-- AI KPI & PROFIT COACH -->
      <section class="paper-card ai-coach-card" aria-label="AI Business KPI Coach">
        <div class="section-header">
          <div>
            <h2 class="section-title">AI Business KPI &amp; Profit Coach</h2>
            <p class="section-sub">Live Prime Inc. Reefer profit analysis powered by <strong>${escapeHtml(ai?.label || 'OTR Smart Engine')}</strong></p>
          </div>
          <button type="button" class="btn btn-sm" id="btn-refresh-coach">Refresh Briefing</button>
        </div>

        <div id="ai-coach-body">
          ${this.renderCoachBody()}
        </div>

        <div class="pill-group" style="margin-top:12px;">
          <button type="button" class="filter-pill" data-coach-q="How do I lower fuel cost per mile?">How do I lower fuel cost?</button>
          <button type="button" class="filter-pill" data-coach-q="Where am I losing margin on deadhead?">Deadhead impact</button>
          <button type="button" class="filter-pill" data-coach-q="Estimate my quarterly IRS tax reserve">Quarterly tax reserve</button>
          <button type="button" class="filter-pill" data-coach-q="Which lane pays best and which needs improvement?">Best vs worst lanes</button>
        </div>

        <form class="ai-qa-bar" id="ai-coach-form">
          <input id="ai-coach-input" type="text" placeholder="Ask Mile Monkey AI about MPG, deadhead, Prime split, or weekly profit..." value="${escapeHtml(this.lastQuestion)}" />
          <button type="submit" class="btn btn-primary" id="btn-ask-coach">Ask AI Coach</button>
        </form>
      </section>

      <!-- LOAD & SETTLEMENT LEDGER -->
      <section class="paper-card" aria-label="Load and Settlement Ledger">
        <div class="section-header">
          <div>
            <h2 class="section-title">OTR Load &amp; Settlement Ledger (${kpis.loadSummaries.length})</h2>
            <p class="section-sub">${escapeHtml(businessProfile.truckName)} · Fixed overhead ${formatMoney(businessProfile.weeklyFixedCost)}/wk</p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm" id="btn-open-profile-settings">LLC &amp; Split Settings</button>
            <button type="button" class="btn btn-sm btn-primary" id="btn-open-log-load">+ Log Load</button>
          </div>
        </div>

        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date / Wk</th>
                <th>Lane</th>
                <th>Cargo &amp; Temp</th>
                <th>Miles (L + DH)</th>
                <th>MPG</th>
                <th>Settlement</th>
                <th>RPM</th>
                <th>Var. Cost</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${[...kpis.loadSummaries]
                .reverse()
                .map(
                  (l) => `
                <tr>
                  <td class="mono">${escapeHtml(formatShortDate(l.date))}<br/><small style="color:var(--ink-muted);">${escapeHtml(l.weekLabel)}</small></td>
                  <td><strong>${escapeHtml(l.origin)}</strong><br/><small style="color:var(--ink-muted);">&rarr; ${escapeHtml(l.destination)}</small></td>
                  <td>${escapeHtml(l.commodity)}<br/><span class="stamp-badge stamp-sand mono" style="font-size:0.7rem; padding:1px 6px;">${escapeHtml(l.reeferTempF)}°F</span></td>
                  <td class="mono">${l.loadedMiles.toLocaleString()} + ${l.deadheadMiles}</td>
                  <td class="mono">${l.mpg.toFixed(1)}</td>
                  <td class="mono"><strong>${formatMoney(l.ownerSettlement)}</strong></td>
                  <td class="mono">$${l.settlementRpm.toFixed(2)}</td>
                  <td class="mono">${formatMoney(l.variableCost)}</td>
                  <td><span class="stamp-badge ${l.status === 'In Transit' ? 'stamp-amber' : 'stamp-pine'}">${escapeHtml(l.status)}</span></td>
                  <td><button type="button" class="btn btn-sm btn-ghost" data-delete-load="${escapeHtml(l.id)}" title="Delete load">&times;</button></td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;

    this.renderWeeklySvgChart();
    this.renderBreakdownSvgChart();
    this.bindEvents();
  }

  renderCoachBody() {
    if (!this.coachData) {
      return `<p style="color:var(--ink-muted); margin:0;">Analyzing Mile Monkey LLC weekly settlements, fuel burn, and lane margins...</p>`;
    }
    const c = this.coachData;
    return `
      <div>
        <div style="font-family:var(--font-display); font-size:1.12rem; font-weight:700; color:var(--pine);">${escapeHtml(c.headline)}</div>
        <p style="margin:4px 0 0; font-size:0.9rem; color:var(--ink-secondary);">${escapeHtml(c.summary)}</p>
        <div class="ai-insights-grid">
          ${(c.insights || [])
            .map(
              (ins) => `
            <div class="ai-insight-item">
              <div style="font-weight:700; font-size:0.9rem;">${escapeHtml(ins.title)}</div>
              <div class="ai-insight-metric">${escapeHtml(ins.metric)} · ${escapeHtml(ins.impact)}</div>
              <p style="margin:6px 0 0; font-size:0.82rem; color:var(--ink-secondary);">${escapeHtml(ins.action)}</p>
            </div>
          `
            )
            .join('')}
        </div>
        ${
          c.answer
            ? `<div class="ai-answer-box"><strong>Coach Take:</strong> ${escapeHtml(c.answer)}</div>`
            : ''
        }
      </div>
    `;
  }

  renderWeeklySvgChart() {
    const host = document.getElementById('weekly-chart-host');
    if (!host || !this.ownerState?.kpis?.weeklySeries?.length) return;
    const data = this.ownerState.kpis.weeklySeries;

    const W = 640;
    const H = 265;
    const padL = 58;
    const padR = 24;
    const padT = 22;
    const padB = 38;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxVal = Math.max(
      2000,
      ...data.map((d) => Math.max(d.grossSettlement, d.operatingCost, d.netProfit))
    );
    const yMax = Math.ceil(maxVal / 1500) * 1500;
    const yFor = (v) => padT + plotH - (Math.max(0, v) / yMax) * plotH;

    const stepX = plotW / data.length;
    const barW = Math.min(34, stepX * 0.28);

    const gridLines = [0, 0.25, 0.5, 0.75, 1]
      .map((frac) => {
        const val = Math.round(yMax * frac);
        const y = yFor(val);
        return `
          <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#DDD3C1" stroke-dasharray="3 4" />
          <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" font-family="JetBrains Mono, monospace" fill="#565E57">$${(val / 1000).toFixed(1)}k</text>
        `;
      })
      .join('');

    const bars = data
      .map((d, i) => {
        const cx = padL + stepX * i + stepX / 2;
        const ySettle = yFor(d.grossSettlement);
        const hSettle = padT + plotH - ySettle;
        const yCost = yFor(d.operatingCost);
        const hCost = padT + plotH - yCost;

        return `
          <g class="wk-col" data-idx="${i}">
            <rect x="${cx - barW - 3}" y="${ySettle}" width="${barW}" height="${hSettle}" rx="4" fill="#1D4B3B" />
            <rect x="${cx + 3}" y="${yCost}" width="${barW}" height="${hCost}" rx="4" fill="#B84B2F" opacity="0.88" />
            <text x="${cx}" y="${H - 12}" text-anchor="middle" font-size="12" font-weight="700" font-family="JetBrains Mono, monospace" fill="#1F2421">${escapeHtml(d.weekLabel)}</text>
            <rect x="${padL + stepX * i}" y="${padT}" width="${stepX}" height="${plotH}" fill="transparent" class="wk-hover-target" data-idx="${i}" />
          </g>
        `;
      })
      .join('');

    const profitPoints = data.map((d, i) => {
      const cx = padL + stepX * i + stepX / 2;
      return { cx, cy: yFor(d.netProfit), d };
    });

    const linePath = profitPoints
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.cx.toFixed(1)} ${p.cy.toFixed(1)}`)
      .join(' ');

    const dots = profitPoints
      .map(
        (p) => `
      <circle cx="${p.cx}" cy="${p.cy}" r="5.5" fill="#C97316" stroke="#FCF9F3" stroke-width="2" />
    `
      )
      .join('');

    host.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; min-width:340px;" role="img" aria-label="Weekly Settlement vs Operating Cost and Net Profit chart">
        ${gridLines}
        ${bars}
        <path d="${linePath}" fill="none" stroke="#C97316" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
        ${dots}
      </svg>
      <div class="chart-tooltip hidden" id="weekly-chart-tooltip"></div>
    `;

    const tooltip = document.getElementById('weekly-chart-tooltip');
    host.querySelectorAll('.wk-hover-target').forEach((rect) => {
      rect.addEventListener('mouseenter', (e) => {
        const d = data[Number(rect.dataset.idx)];
        if (!d || !tooltip) return;
        tooltip.innerHTML = `
          <strong>${escapeHtml(d.weekLabel)} (${d.loadCount} loads · ${d.miles.toLocaleString()} mi)</strong><br/>
          Settlement: ${formatMoney(d.grossSettlement)}<br/>
          Op. Cost: ${formatMoney(d.operatingCost)}<br/>
          Net Profit: <strong>${formatMoney(d.netProfit)}</strong> (${d.mpg} MPG)
        `;
        tooltip.classList.remove('hidden');
        const box = host.getBoundingClientRect();
        tooltip.style.left = `${Math.min(box.width - 190, Math.max(8, e.clientX - box.left + 10))}px`;
        tooltip.style.top = '12px';
      });
      rect.addEventListener('mouseleave', () => tooltip?.classList.add('hidden'));
    });
  }

  renderBreakdownSvgChart() {
    const host = document.getElementById('breakdown-chart-host');
    if (!host || !this.ownerState?.kpis?.costBreakdown?.length) return;
    const segments = this.ownerState.kpis.costBreakdown;
    const total = Math.max(1, segments.reduce((acc, s) => acc + Math.max(0, s.amount), 0));

    const W = 480;
    const H = 64;
    let cursorX = 0;

    const rects = segments
      .map((seg, i) => {
        const w = (Math.max(0, seg.amount) / total) * W;
        const x = cursorX;
        cursorX += w;
        const pct = Math.round((seg.amount / total) * 100);
        return `
          <rect x="${x.toFixed(1)}" y="10" width="${Math.max(2, w).toFixed(1)}" height="36" fill="${seg.color}" stroke="#FCF9F3" stroke-width="1.5" class="bd-seg" data-idx="${i}" />
          ${
            w > 46
              ? `<text x="${(x + w / 2).toFixed(1)}" y="33" text-anchor="middle" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace" fill="#FCF9F3">${pct}%</text>`
              : ''
          }
        `;
      })
      .join('');

    host.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto;" role="img" aria-label="Settlement Dollar Breakdown">
        <clipPath id="bd-clip"><rect x="0" y="10" width="${W}" height="36" rx="8" /></clipPath>
        <g clip-path="url(#bd-clip)">${rects}</g>
      </svg>
      <div class="chart-tooltip hidden" id="breakdown-tooltip"></div>
    `;

    const tooltip = document.getElementById('breakdown-tooltip');
    host.querySelectorAll('.bd-seg').forEach((el) => {
      el.addEventListener('mouseenter', (e) => {
        const seg = segments[Number(el.dataset.idx)];
        if (!seg || !tooltip) return;
        const pct = ((seg.amount / total) * 100).toFixed(1);
        tooltip.innerHTML = `<strong>${escapeHtml(seg.label)}</strong>: ${formatMoney(seg.amount)} (${pct}%)`;
        tooltip.classList.remove('hidden');
        const box = host.getBoundingClientRect();
        tooltip.style.left = `${Math.min(box.width - 170, Math.max(8, e.clientX - box.left))}px`;
        tooltip.style.top = '0px';
      });
      el.addEventListener('mouseleave', () => tooltip?.classList.add('hidden'));
    });
  }

  bindEvents() {
    document.getElementById('btn-refresh-coach')?.addEventListener('click', () => {
      this.askCoach(document.getElementById('ai-coach-input')?.value || '');
    });

    this.container.querySelectorAll('[data-coach-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.dataset.coachQ;
        const input = document.getElementById('ai-coach-input');
        if (input) input.value = q;
        this.askCoach(q);
      });
    });

    document.getElementById('ai-coach-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('ai-coach-input')?.value.trim() || '';
      this.askCoach(q);
    });

    document.getElementById('btn-open-log-load')?.addEventListener('click', () => this.openLogLoadModal());
    document.getElementById('btn-open-profile-settings')?.addEventListener('click', () => this.openSettingsModal());

    this.container.querySelectorAll('[data-delete-load]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.deleteLoad;
        await apiFetch(`/api/owner/loads/${encodeURIComponent(id)}`, { method: 'DELETE' });
        showToast('Load removed and KPIs recalculated.');
        await this.loadAndRender();
        this.app.refreshMapSilently();
      });
    });
  }

  async askCoach(question) {
    this.lastQuestion = question;
    const bodyEl = document.getElementById('ai-coach-body');
    if (bodyEl) {
      bodyEl.innerHTML = `<p style="color:var(--ink-muted); margin:0;">Thinking through your Mile Monkey LLC settlements...</p>`;
    }
    try {
      this.coachData = await apiFetch('/api/ai/kpi-coach', {
        method: 'POST',
        body: JSON.stringify({ question }),
      });
      if (bodyEl) bodyEl.innerHTML = this.renderCoachBody();
    } catch (err) {
      if (bodyEl) bodyEl.innerHTML = `<p style="color:var(--terracotta);">${escapeHtml(err.message)}</p>`;
    }
  }

  openLogLoadModal() {
    const today = new Date().toISOString().slice(0, 10);
    openModal(`
      <div class="modal-header">
        <div>
          <h2 class="modal-title">Log Completed or Active Load</h2>
          <p class="section-sub">Adds to your KPI ledger and plots on the Family Road Atlas</p>
        </div>
        <button type="button" class="modal-close-btn" id="btn-close-modal">&times;</button>
      </div>
      <form id="log-load-form" style="display:grid; gap:12px;">
        <div class="form-grid-2">
          <div class="field-group">
            <label for="ll-origin">Origin City, ST</label>
            <input id="ll-origin" list="us-hubs-datalist" required placeholder="Green Bay, WI" />
          </div>
          <div class="field-group">
            <label for="ll-dest">Destination City, ST</label>
            <input id="ll-dest" list="us-hubs-datalist" required placeholder="Dallas, TX" />
          </div>
          <div class="field-group">
            <label for="ll-week">Week Bucket</label>
            <input id="ll-week" value="W5" required />
          </div>
          <div class="field-group">
            <label for="ll-date">Date</label>
            <input id="ll-date" type="date" value="${today}" required />
          </div>
          <div class="field-group">
            <label for="ll-loaded">Loaded Miles</label>
            <input id="ll-loaded" type="number" min="1" value="1050" required />
          </div>
          <div class="field-group">
            <label for="ll-dh">Deadhead Miles</label>
            <input id="ll-dh" type="number" min="0" value="40" required />
          </div>
          <div class="field-group">
            <label for="ll-lh">Gross Linehaul ($)</label>
            <input id="ll-lh" type="number" min="0" step="0.01" value="2850" required />
          </div>
          <div class="field-group">
            <label for="ll-fsc">Fuel Surcharge ($)</label>
            <input id="ll-fsc" type="number" min="0" step="0.01" value="510" required />
          </div>
          <div class="field-group">
            <label for="ll-tfuel">Tractor Fuel ($)</label>
            <input id="ll-tfuel" type="number" min="0" step="0.01" value="475" required />
          </div>
          <div class="field-group">
            <label for="ll-rfuel">Reefer Fuel ($)</label>
            <input id="ll-rfuel" type="number" min="0" step="0.01" value="65" required />
          </div>
          <div class="field-group">
            <label for="ll-tolls">Tolls &amp; CAT Scales ($)</label>
            <input id="ll-tolls" type="number" min="0" step="0.01" value="35" />
          </div>
          <div class="field-group">
            <label for="ll-mpg">Trip MPG</label>
            <input id="ll-mpg" type="number" min="4" max="12" step="0.1" value="8.6" />
          </div>
          <div class="field-group">
            <label for="ll-commodity">Commodity</label>
            <input id="ll-commodity" value="Refrigerated Dairy &amp; Produce" required />
          </div>
          <div class="field-group">
            <label for="ll-temp">Reefer Temp (°F)</label>
            <input id="ll-temp" type="number" value="34" required />
          </div>
        </div>
        <div class="field-group">
          <label for="ll-status">Status</label>
          <select id="ll-status">
            <option value="Completed">Completed</option>
            <option value="In Transit">In Transit</option>
          </select>
        </div>
        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button type="button" class="btn" id="btn-cancel-load">Cancel</button>
          <button type="submit" class="btn btn-primary" id="btn-submit-load">Save Load</button>
        </div>
      </form>
    `);

    document.getElementById('btn-close-modal')?.addEventListener('click', closeModal);
    document.getElementById('btn-cancel-load')?.addEventListener('click', closeModal);
    document.getElementById('log-load-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        origin: document.getElementById('ll-origin').value.trim(),
        destination: document.getElementById('ll-dest').value.trim(),
        weekLabel: document.getElementById('ll-week').value.trim(),
        date: document.getElementById('ll-date').value,
        loadedMiles: Number(document.getElementById('ll-loaded').value),
        deadheadMiles: Number(document.getElementById('ll-dh').value),
        grossLinehaul: Number(document.getElementById('ll-lh').value),
        fuelSurcharge: Number(document.getElementById('ll-fsc').value),
        tractorFuelCost: Number(document.getElementById('ll-tfuel').value),
        reeferFuelCost: Number(document.getElementById('ll-rfuel').value),
        tollsAndScales: Number(document.getElementById('ll-tolls').value),
        mpg: Number(document.getElementById('ll-mpg').value),
        commodity: document.getElementById('ll-commodity').value.trim(),
        reeferTempF: Number(document.getElementById('ll-temp').value),
        status: document.getElementById('ll-status').value,
      };
      await apiFetch('/api/owner/loads', { method: 'POST', body: JSON.stringify(payload) });
      closeModal();
      this.coachData = null;
      showToast('Load saved! KPIs & Family Map updated.');
      await this.loadAndRender();
      this.app.refreshMapSilently();
    });
  }

  openSettingsModal() {
    const p = this.ownerState.businessProfile;
    openModal(`
      <div class="modal-header">
        <div>
          <h2 class="modal-title">Mile Monkey LLC &amp; Prime Split Settings</h2>
          <p class="section-sub">Adjust contract split %, weekly fixed truck overhead, and KPI targets</p>
        </div>
        <button type="button" class="modal-close-btn" id="btn-close-modal">&times;</button>
      </div>
      <form id="profile-settings-form" style="display:grid; gap:12px;">
        <div class="form-grid-2">
          <div class="field-group">
            <label for="ps-truck">Rig Name</label>
            <input id="ps-truck" value="${escapeHtml(p.truckName)}" />
          </div>
          <div class="field-group">
            <label for="ps-split">Prime Owner Split (%)</label>
            <input id="ps-split" type="number" min="50" max="95" step="0.5" value="${escapeHtml(p.ownerSplitPct)}" />
          </div>
          <div class="field-group">
            <label for="ps-fixed">Weekly Fixed Overhead ($/wk)</label>
            <input id="ps-fixed" type="number" min="0" step="5" value="${escapeHtml(p.weeklyFixedCost)}" />
          </div>
          <div class="field-group">
            <label for="ps-tax">Quarterly Tax Reserve (%)</label>
            <input id="ps-tax" type="number" min="0" max="45" value="${escapeHtml(p.taxReservePct)}" />
          </div>
          <div class="field-group">
            <label for="ps-mpg">Target Tractor MPG</label>
            <input id="ps-mpg" type="number" min="5" max="12" step="0.1" value="${escapeHtml(p.targetMpg)}" />
          </div>
          <div class="field-group">
            <label for="ps-dh">Max Target Deadhead (%)</label>
            <input id="ps-dh" type="number" min="1" max="35" step="0.5" value="${escapeHtml(p.targetDeadheadPct)}" />
          </div>
        </div>
        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button type="button" class="btn" id="btn-cancel-settings">Cancel</button>
          <button type="submit" class="btn btn-primary" id="btn-save-settings">Save Settings</button>
        </div>
      </form>
    `);

    document.getElementById('btn-close-modal')?.addEventListener('click', closeModal);
    document.getElementById('btn-cancel-settings')?.addEventListener('click', closeModal);
    document.getElementById('profile-settings-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await apiFetch('/api/owner/profile', {
        method: 'PUT',
        body: JSON.stringify({
          truckName: document.getElementById('ps-truck').value.trim(),
          ownerSplitPct: Number(document.getElementById('ps-split').value),
          weeklyFixedCost: Number(document.getElementById('ps-fixed').value),
          taxReservePct: Number(document.getElementById('ps-tax').value),
          targetMpg: Number(document.getElementById('ps-mpg').value),
          targetDeadheadPct: Number(document.getElementById('ps-dh').value),
        }),
      });
      closeModal();
      this.coachData = null;
      showToast('Business settings saved and KPIs recalculated.');
      await this.loadAndRender();
    });
  }
}
