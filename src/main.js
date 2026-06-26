import './style.css';
import { S } from './state.js';
import { PERIODS } from './constants.js';
import { loadAll, isRefreshing } from './api.js';
import { renderKPIs } from './renderers/kpi.js';
import { renderAccounts } from './renderers/accounts.js';
import { renderChart, renderChartLegend } from './renderers/chart.js';
import { renderBrands } from './renderers/brands.js';
import { renderExcursions } from './renderers/excursions.js';
import { renderTable, toggleSort, toggleTable } from './renderers/table.js';
import { renderDrawer } from './renderers/drawer.js';

// ── Expose handlers needed by inline onclick in dynamic HTML
window.setState    = setState;
window.openDrawer  = openDrawer;
window.closeDrawer = closeDrawer;
window.toggleSort  = toggleSort;
window.toggleTable = toggleTable;
window.refreshData = refreshData;

// ── State management

function setState(patch) {
  const prev = { ...S };
  Object.assign(S, typeof patch === 'function' ? patch(S) : patch);

  if (S.period !== prev.period) {
    renderPeriodSeg();
    updateDateText();
    refreshData();
  }
  if (S.sortKey !== prev.sortKey || S.sortDir !== prev.sortDir) renderTable();
  if (S.drawer !== prev.drawer) renderDrawer();
}

// ── Drawer

function openDrawer(brand) {
  setState({ drawer: brand });
}

function closeDrawer() {
  setState({ drawer: null });
}

document.addEventListener('open-drawer', e => openDrawer(e.detail));
document.addEventListener('close-drawer', () => closeDrawer());

// ── Render all panels

function renderAll() {
  renderKPIs();
  renderAccounts();
  renderChart();
  renderChartLegend();
  renderBrands();
  renderExcursions();
  renderTable();
  if (S.drawer) renderDrawer();
}

// ── Period segment control

function renderPeriodSeg() {
  document.querySelectorAll('.seg-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.period === S.period);
  });
}

function updateDateText() {
  const el = document.getElementById('date-text');
  if (!el) return;
  const p = PERIODS.find(x => x.key === S.period);
  if (!p) return;
  const since = p.since();
  const until = p.until();
  el.textContent = since === until ? since : `${since} → ${until}`;
}

// ── Data refresh

async function refreshData() {
  const btn = document.getElementById('sync-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Actualizando…'; }
  const loading = document.getElementById('loading-overlay');
  if (loading) loading.style.display = 'flex';

  try {
    await loadAll(S.period);
    renderAll();
  } catch (err) {
    console.error('Error cargando datos:', err);
    const el = document.getElementById('loading-text');
    if (el) el.textContent = 'Error: ' + err.message;
    setTimeout(() => { if (loading) loading.style.display = 'none'; }, 3000);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '↻ Actualizar'; }
    if (loading) loading.style.display = 'none';

    const el = document.getElementById('sync-info');
    if (el) el.textContent = 'Actualizado ' + new Date().toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit' });
  }
}

// ── Init

async function init() {
  // Wire period segment buttons
  document.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => setState({ period: btn.dataset.period }));
  });

  // Wire sync button
  const syncBtn = document.getElementById('sync-btn');
  if (syncBtn) syncBtn.addEventListener('click', refreshData);

  renderPeriodSeg();
  updateDateText();
  await refreshData();
}

document.addEventListener('DOMContentLoaded', init);
