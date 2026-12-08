import { apiFetch, closeModal, escapeHtml, openModal, showToast } from './api.js';
import { MapVlogView } from './map-vlog.js';
import { KpiView } from './kpis.js';
import { PlannerView } from './planner.js';

const HERO_META = {
  map: {
    eyebrow: 'LIVE OTR ROAD JOURNAL · UNIT #663122 & MILES',
    h1: 'Cross-Country Road Atlas & Family Vlog',
    subtitle: 'Follow real-time check-ins, active reefer lanes, and road-trip postcards from across America.',
  },
  kpis: {
    eyebrow: 'MILE MONKEY LLC · PRIME INC. REEFER FLEET',
    h1: 'Business KPIs & Settlement Performance',
    subtitle: 'Weekly settlements, MPG efficiency, deadhead discipline, quarterly tax reserve, and AI profit coaching.',
  },
  planner: {
    eyebrow: 'FMCSA HOS & REEFER DISPATCH ANALYZER',
    h1: 'OTR Trip Planner & Load Strategist',
    subtitle: 'Evaluate dispatch offers with Prime 72% settlement math, reefer burn, 11/14/70-hr schedules, and AI guidance.',
  },
};

class MileMonkeyApp {
  constructor() {
    this.auth = { passcodeRequired: false, authenticated: true, ai: null };
    this.hubs = [];
    this.familyShareMode = false;
    this.activeView = 'map';

    this.mapView = new MapVlogView(document.getElementById('view-map'), this);
    this.kpiView = new KpiView(document.getElementById('view-kpis'), this);
    this.plannerView = new PlannerView(document.getElementById('view-planner'), this);
  }

  canEdit() {
    return !this.familyShareMode && this.auth.authenticated;
  }

  async init() {
    const url = new URL(window.location.href);
    this.familyShareMode =
      url.pathname === '/family' || url.searchParams.get('mode') === 'family';

    const [authStatus, hubsRes] = await Promise.all([
      apiFetch('/api/auth/status'),
      apiFetch('/api/hubs'),
    ]);

    this.auth = authStatus;
    this.hubs = hubsRes.hubs || [];
    this.populateHubsDatalist();

    const aiBadge = document.getElementById('footer-ai-badge');
    if (aiBadge && authStatus.ai) {
      aiBadge.textContent = `AI Engine: ${authStatus.ai.label}`;
    }

    this.bindGlobalEvents();
    this.syncChrome();

    const hashView = window.location.hash.replace('#', '');
    const initialView = ['map', 'kpis', 'planner'].includes(hashView) ? hashView : 'map';
    await this.switchView(this.familyShareMode ? 'map' : initialView);
  }

  populateHubsDatalist() {
    const dl = document.getElementById('us-hubs-datalist');
    if (!dl) return;
    dl.innerHTML = this.hubs
      .map((h) => `<option value="${escapeHtml(h.name)}">${escapeHtml(h.primeTerminal ? 'Prime Terminal' : h.highway)}</option>`)
      .join('');
  }

  bindGlobalEvents() {
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const view = btn.dataset.view;
        if ((view === 'kpis' || view === 'planner') && !this.auth.authenticated && this.auth.passcodeRequired) {
          this.openUnlockModal(view);
          return;
        }
        await this.switchView(view);
      });
    });

    document.getElementById('btn-mode-toggle')?.addEventListener('click', async () => {
      this.familyShareMode = !this.familyShareMode;
      this.syncChrome();
      if (this.familyShareMode) {
        await this.switchView('map');
        showToast('Previewing clean Family & Friends view (business tabs hidden).');
      } else {
        await this.switchView(this.activeView);
        showToast('Switched back to Owner View.');
      }
    });

    document.getElementById('btn-share-family')?.addEventListener('click', async () => {
      const shareUrl = `${window.location.origin}/?mode=family`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Family & Friends share link copied!');
      } catch {
        showToast(`Share URL: ${shareUrl}`);
      }
    });

    document.getElementById('modal-root')?.addEventListener('click', (e) => {
      if (e.target.id === 'modal-root') closeModal();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
  }

  syncChrome() {
    const nav = document.getElementById('primary-nav');
    const modeBtn = document.getElementById('btn-mode-toggle');
    const kpiTab = document.getElementById('nav-tab-kpis');
    const plannerTab = document.getElementById('nav-tab-planner');

    if (this.familyShareMode) {
      kpiTab?.classList.add('hidden');
      plannerTab?.classList.add('hidden');
      nav?.classList.add('hidden');
      if (modeBtn) modeBtn.textContent = 'Owner Mode';
    } else {
      kpiTab?.classList.remove('hidden');
      plannerTab?.classList.remove('hidden');
      nav?.classList.remove('hidden');
      if (modeBtn) modeBtn.textContent = 'Family View';
    }
  }

  async switchView(view) {
    if (this.familyShareMode) view = 'map';
    if ((view === 'kpis' || view === 'planner') && !this.auth.authenticated && this.auth.passcodeRequired) {
      this.openUnlockModal(view);
      return;
    }

    this.activeView = view;
    window.history.replaceState(null, '', this.familyShareMode ? '/?mode=family' : `#${view}`);

    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.view === view);
    });

    document.getElementById('view-map')?.classList.toggle('hidden', view !== 'map');
    document.getElementById('view-kpis')?.classList.toggle('hidden', view !== 'kpis');
    document.getElementById('view-planner')?.classList.toggle('hidden', view !== 'planner');

    const meta = HERO_META[view] || HERO_META.map;
    document.getElementById('hero-eyebrow').textContent = meta.eyebrow;
    document.getElementById('page-main-h1').textContent = meta.h1;
    document.getElementById('hero-subtitle').textContent = meta.subtitle;

    try {
      if (view === 'map') {
        await this.mapView.loadAndRender();
        this.mapView.invalidateSize();
      } else if (view === 'kpis') {
        await this.kpiView.loadAndRender();
      } else if (view === 'planner') {
        await this.plannerView.loadAndRender();
        this.plannerView.invalidateSize();
      }
    } catch (err) {
      console.error('View load error:', err);
      showToast(err.message || 'Unable to load view data.');
    }
  }

  async refreshMapSilently() {
    if (this.activeView === 'map') {
      await this.mapView.loadAndRender();
    }
  }

  async refreshAllAfterMutation() {
    if (this.activeView === 'planner') {
      this.ownerState = null;
      await this.plannerView.loadAndRender();
    }
    this.kpiView.coachData = null;
  }

  openUnlockModal(targetView) {
    openModal(`
      <div class="modal-header">
        <div>
          <h2 class="modal-title">Owner Access Passcode</h2>
          <p class="section-sub">Enter your Mile Monkey LLC owner passcode to view financials &amp; trip planner</p>
        </div>
        <button type="button" class="modal-close-btn" id="btn-close-modal">&times;</button>
      </div>
      <form id="owner-unlock-form" style="display:grid; gap:12px;">
        <div class="field-group">
          <label for="owner-pass-input">Owner Passcode</label>
          <input id="owner-pass-input" type="password" required placeholder="Enter passcode" />
        </div>
        <p id="owner-pass-error" style="color:var(--terracotta); margin:0; font-size:0.84rem;"></p>
        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button type="button" class="btn" id="btn-cancel-unlock">Cancel</button>
          <button type="submit" class="btn btn-primary" id="btn-submit-unlock">Unlock Owner Tools</button>
        </div>
      </form>
    `);

    document.getElementById('btn-close-modal')?.addEventListener('click', closeModal);
    document.getElementById('btn-cancel-unlock')?.addEventListener('click', closeModal);
    document.getElementById('owner-unlock-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pass = document.getElementById('owner-pass-input').value;
      try {
        await apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ passcode: pass }) });
        this.auth.authenticated = true;
        closeModal();
        showToast('Owner tools unlocked!');
        await this.switchView(targetView);
      } catch (err) {
        document.getElementById('owner-pass-error').textContent = err.message;
      }
    });
  }
}

const app = new MileMonkeyApp();
app.init().catch((err) => {
  console.error('Mile Monkey startup failed:', err);
  showToast('Failed to initialize application.');
});
