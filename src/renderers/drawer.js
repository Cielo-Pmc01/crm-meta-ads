import { BRAND_COLORS, BRAND_CODES } from '../constants.js';
import { BY_BRAND_PERIOD, BY_EXCURSION } from '../constants.js';
import { fmtN, fmtARS, hx } from '../formatters.js';
import { S } from '../state.js';

export function renderDrawer() {
  const container = document.getElementById('drawer-container');
  if (!container) return;

  if (!S.drawer) {
    container.innerHTML = '';
    return;
  }

  const brand = S.drawer;
  const col = BRAND_COLORS[brand] || '#7c827c';
  const code = BRAND_CODES[brand] || brand.slice(0,3).toUpperCase();
  const data = BY_BRAND_PERIOD[brand] || { msgs:0, spend:0 };

  // Excursiones de esta marca
  const excRows = Object.entries(BY_EXCURSION)
    .filter(([,v]) => v.brand === brand && v.msgs > 0)
    .sort((a,b) => b[1].msgs - a[1].msgs);

  const maxExcMsgs = Math.max(...excRows.map(([,v])=>v.msgs), 1);

  container.innerHTML = `
  <div class="drawer-overlay" onclick="if(event.target===this)window.closeDrawer()">
    <div class="drawer-panel" onclick="event.stopPropagation()">
      <div class="drawer-hdr">
        <span class="drawer-chip" style="background:${col}18;color:${col}">${hx(code)}</span>
        <div class="drawer-info">
          <span class="drawer-name">${hx(brand)}</span>
          <span class="drawer-sub-txt">Detalle de marca</span>
        </div>
        <button class="drawer-x" onclick="window.closeDrawer()">✕</button>
      </div>

      <div class="drawer-stats">
        <div class="drawer-stat">
          <div class="drawer-stat-lbl">Mensajes</div>
          <div class="drawer-stat-val" style="color:${col}">${fmtN(data.msgs)}</div>
        </div>
        <div class="drawer-stat">
          <div class="drawer-stat-lbl">Inversión</div>
          <div class="drawer-stat-val">${fmtARS(data.spend)}</div>
        </div>
        <div class="drawer-stat">
          <div class="drawer-stat-lbl">CPL</div>
          <div class="drawer-stat-val">${data.msgs > 0 ? fmtARS(data.spend / data.msgs) : '—'}</div>
        </div>
      </div>

      ${excRows.length > 0 ? `
      <div class="drawer-exc-title">TOP EXCURSIONES</div>
      <div class="drawer-exc-list">
        ${excRows.map(([exc, v]) => {
          const pct = Math.round((v.msgs / maxExcMsgs) * 100);
          return `
          <div class="drawer-exc-item">
            <div class="drawer-exc-top">
              <span class="drawer-exc-name">${hx(exc)}</span>
              <span class="drawer-exc-msgs" style="color:${col}">${fmtN(v.msgs)}</span>
            </div>
            <div class="drawer-exc-bar"><div class="drawer-exc-fill" style="width:${pct}%"></div></div>
          </div>`;
        }).join('')}
      </div>` : '<div style="color:var(--muted);font-size:12px">Sin excursiones detalladas para este período</div>'}
    </div>
  </div>`;
}
