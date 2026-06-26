import { BY_EXCURSION } from '../constants.js';
import { fmtN, hx } from '../formatters.js';

export function renderExcursions() {
  const el = document.getElementById('exc-list');
  if (!el) return;

  const rows = Object.entries(BY_EXCURSION)
    .sort((a,b) => b[1].msgs - a[1].msgs)
    .slice(0, 8);

  if (!rows.length) { el.innerHTML = '<div style="color:var(--muted);font-size:12px;padding:12px">Sin datos</div>'; return; }

  const maxMsgs = Math.max(...rows.map(([,v]) => v.msgs), 1);

  el.innerHTML = rows.map(([exc, v]) => {
    const pct = Math.round((v.msgs / maxMsgs) * 100);
    return `
    <div class="exc-row">
      <span class="exc-name" title="${hx(exc)}">${hx(exc)}</span>
      <div class="exc-bar-wrap"><div class="exc-bar-fill" style="width:${pct}%"></div></div>
      <span class="exc-msgs">${fmtN(v.msgs)}</span>
    </div>`;
  }).join('');
}
