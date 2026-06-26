import { BRAND_COLORS, BRAND_CODES } from '../constants.js';
import { BY_BRAND_PERIOD } from '../constants.js';
import { fmtN, hx } from '../formatters.js';

export function renderBrands() {
  const el = document.getElementById('brand-list');
  if (!el) return;

  const rows = Object.entries(BY_BRAND_PERIOD)
    .filter(([,v]) => v.msgs > 0)
    .sort((a,b) => b[1].msgs - a[1].msgs);

  if (!rows.length) { el.innerHTML = '<div style="color:var(--muted);font-size:12px;padding:12px">Sin datos</div>'; return; }

  const maxMsgs = Math.max(...rows.map(([,v]) => v.msgs), 1);

  el.innerHTML = rows.map(([brand, v], i) => {
    const col = BRAND_COLORS[brand] || '#7c827c';
    const code = BRAND_CODES[brand] || brand.slice(0,3).toUpperCase();
    const pct = Math.round((v.msgs / maxMsgs) * 100);
    return `
    <div class="brand-row" onclick="window.openDrawer('${hx(brand)}')">
      <span class="brand-rank">${i+1}</span>
      <span class="brand-chip" style="background:${col}18;color:${col}">${hx(code)}</span>
      <div class="brand-info">
        <div class="brand-name-row">
          <span class="brand-name">${hx(brand)}</span>
          <span class="brand-msgs" style="color:${col}">${fmtN(v.msgs)}</span>
        </div>
        <div class="brand-bar"><div class="brand-bar-fill" style="width:${pct}%;background:${col}"></div></div>
      </div>
    </div>`;
  }).join('');
}

export function openDrawer(brand) {
  // Dispatched to window in main.js — imported by drawer renderer
  const ev = new CustomEvent('open-drawer', { detail: brand });
  document.dispatchEvent(ev);
}

export function closeDrawer() {
  const ev = new CustomEvent('close-drawer');
  document.dispatchEvent(ev);
}
