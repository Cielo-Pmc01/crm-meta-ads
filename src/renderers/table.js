import { BY_EXCURSION, BRAND_COLORS, BRAND_CODES, TABLE_ROWS_INIT } from '../constants.js';
import { BY_BRAND_PERIOD } from '../constants.js';
import { fmtN, fmtARS, hx } from '../formatters.js';
import { S } from '../state.js';

export let tableExpanded = false;

export function setTableExpanded(v) { tableExpanded = v; }

export function toggleTable() {
  tableExpanded = !tableExpanded;
  renderTable();
}

export function toggleSort(key) {
  if (S.sortKey === key) {
    S.sortDir = S.sortDir === 'desc' ? 'asc' : 'desc';
  } else {
    S.sortKey = key;
    S.sortDir = 'desc';
  }
  renderTable();
}

export function renderTable() {
  const el = document.getElementById('table-body');
  const vmBtn = document.getElementById('ver-mas-btn');
  if (!el) return;

  // Build unified row set from BY_EXCURSION + BY_BRAND_PERIOD
  const excRows = Object.entries(BY_EXCURSION).map(([name, v]) => ({
    name,
    brand: v.brand || '—',
    mensajes: v.msgs,
    inversion: v.spend,
    cpl: v.msgs > 0 ? v.spend / v.msgs : 0,
    tipo: 'excursion',
  }));

  // Also add brand aggregate rows that don't appear in excursions
  const allRows = excRows.length > 0 ? excRows : Object.entries(BY_BRAND_PERIOD).map(([brand, v]) => ({
    name: brand,
    brand,
    mensajes: v.msgs,
    inversion: v.spend,
    cpl: v.msgs > 0 ? v.spend / v.msgs : 0,
    tipo: 'marca',
  }));

  const sorted = [...allRows].sort((a,b) => {
    const dir = S.sortDir === 'asc' ? 1 : -1;
    const va = a[S.sortKey] ?? 0;
    const vb = b[S.sortKey] ?? 0;
    return (va < vb ? -1 : va > vb ? 1 : 0) * dir;
  });

  const visible = tableExpanded ? sorted : sorted.slice(0, TABLE_ROWS_INIT);

  if (!visible.length) {
    el.innerHTML = '<div style="padding:20px 8px;color:var(--muted);font-size:12px">Sin datos para el período</div>';
    if (vmBtn) vmBtn.style.display = 'none';
    return;
  }

  const arrow = (k) => {
    if (S.sortKey !== k) return '<span style="opacity:.3">↕</span>';
    return S.sortDir === 'asc' ? '↑' : '↓';
  };

  const head = `
  <div class="tbl-head">
    <span class="tbl-hcell no-sort">Nombre</span>
    <span class="tbl-hcell no-sort">Marca</span>
    <span class="tbl-hcell right active" onclick="window.toggleSort('mensajes')">Mensajes ${arrow('mensajes')}</span>
    <span class="tbl-hcell right" onclick="window.toggleSort('inversion')">Inversión ${arrow('inversion')}</span>
    <span class="tbl-hcell right" onclick="window.toggleSort('cpl')">CPL ${arrow('cpl')}</span>
  </div>`;

  el.innerHTML = head + '<div class="tbl-body">' + visible.map(row => {
    const col = BRAND_COLORS[row.brand] || '#7c827c';
    const code = BRAND_CODES[row.brand] || '—';
    return `
    <div class="tbl-row">
      <span class="tbl-cell" title="${hx(row.name)}">${hx(row.name)}</span>
      <div class="tbl-tags"><span class="tbl-tag" style="color:${col};background:${col}18">${hx(code)}</span></div>
      <span class="tbl-mono">${fmtN(row.mensajes)}</span>
      <span class="tbl-mono">${fmtARS(row.inversion)}</span>
      <span class="tbl-cpl">${row.cpl > 0 ? fmtARS(row.cpl) : '—'}</span>
    </div>`;
  }).join('') + '</div>';

  if (vmBtn) {
    if (sorted.length > TABLE_ROWS_INIT) {
      vmBtn.style.display = 'flex';
      vmBtn.textContent = tableExpanded ? '▲ Ver menos' : `Ver más (${sorted.length - TABLE_ROWS_INIT} más)`;
    } else {
      vmBtn.style.display = 'none';
    }
  }
}
