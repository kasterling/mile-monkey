export async function apiFetch(url, options = {}) {
  const opts = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };
  const res = await fetch(url, opts);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = new Error(data?.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatMoney(num, decimals = 0) {
  const n = Number(num || 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);
}

export function formatShortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function showToast(message) {
  const stack = document.getElementById('toast-stack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3200);
}

export function openModal(htmlContent) {
  const root = document.getElementById('modal-root');
  const box = document.getElementById('modal-dialog-content');
  if (!root || !box) return;
  box.innerHTML = htmlContent;
  root.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.classList.add('hidden');
  document.body.style.overflow = '';
}

// Simplified Lower-48 US atlas polygon so map always has crisp vector geography underneath tiles
export const US_OUTLINE_COORDS = [
  [48.99, -124.7], [48.3, -124.7], [46.2, -124.05], [43.0, -124.45], [40.4, -124.4],
  [37.8, -122.5], [34.4, -120.5], [32.55, -117.1], [31.3, -111.1], [31.7, -106.5],
  [29.8, -104.7], [29.2, -102.9], [27.5, -99.5], [25.95, -97.15], [27.8, -97.0],
  [29.3, -94.8], [29.7, -91.4], [29.0, -89.2], [30.3, -88.1], [29.7, -84.9],
  [27.9, -82.8], [25.2, -81.1], [25.7, -80.15], [28.5, -80.5], [30.7, -81.45],
  [32.1, -80.8], [33.9, -77.9], [35.2, -75.5], [36.9, -76.0], [38.9, -74.9],
  [40.5, -74.0], [41.2, -72.0], [41.7, -70.0], [42.4, -71.0], [43.7, -69.9],
  [44.8, -67.0], [47.3, -68.3], [45.0, -71.5], [45.0, -74.9], [43.6, -76.2],
  [43.2, -79.0], [42.0, -83.1], [45.8, -84.7], [46.5, -84.4], [47.4, -88.0],
  [46.8, -92.1], [48.1, -89.6], [49.0, -95.15], [49.0, -117.0], [49.0, -122.8],
  [48.99, -124.7],
];

export function attachAtlasTileLayer(map) {
  if (!window.L) return;
  // Base parchment US landmass layer
  window.L.polygon(US_OUTLINE_COORDS, {
    color: '#c8bba4',
    weight: 1.5,
    fillColor: '#f7f2e8',
    fillOpacity: 0.9,
    interactive: false,
  }).addTo(map);

  const natgeo = window.L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}',
    {
      attribution: 'Tiles &copy; Esri &mdash; National Geographic',
      maxNativeZoom: 12,
      maxZoom: 15,
    }
  );
  let fallbackAdded = false;
  natgeo.on('tileerror', () => {
    if (fallbackAdded) return;
    fallbackAdded = true;
    window.L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 16,
      }
    ).addTo(map);
  });
  natgeo.addTo(map);
}
