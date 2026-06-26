import { ACCOUNTS, MESES, BRAND_COLORS } from '../constants.js';
import { BY_BRAND_YEAR } from '../constants.js';
import { fmtN, hx } from '../formatters.js';

export function renderChart() {
  const el = document.getElementById('chart-wrap');
  if (!el) return;
  if (!ACCOUNTS.length) { el.innerHTML = '<div style="color:var(--muted);padding:12px;font-size:12px">Sin datos</div>'; return; }

  // Build monthly totals per brand (from BY_BRAND_YEAR)
  const brands = Object.keys(BY_BRAND_YEAR);
  // Also compute total by month for height scaling
  const monthTotals = new Array(12).fill(0);
  for (const brand of brands) {
    for (let m = 0; m < 12; m++) {
      monthTotals[m] += (BY_BRAND_YEAR[brand]?.[m] || 0);
    }
  }
  const maxMonth = Math.max(...monthTotals, 1);

  const now = new Date();
  const curMonth = now.getMonth();

  el.innerHTML = MESES.map((mes, m) => {
    const total = monthTotals[m];
    const barH = Math.round((total / maxMonth) * 160);
    const isCur = m === curMonth;

    // Stack segments by brand
    const segs = brands
      .filter(b => (BY_BRAND_YEAR[b]?.[m] || 0) > 0)
      .map(b => {
        const v = BY_BRAND_YEAR[b][m] || 0;
        const segH = Math.round((v / maxMonth) * 160);
        const col = BRAND_COLORS[b] || '#7c827c';
        return `<div class="chart-seg" style="height:${segH}px;background:${col};flex-shrink:0"></div>`;
      }).join('');

    return `
    <div class="chart-col" style="opacity:${m>curMonth?0.35:1}">
      <div class="chart-col-inner">
        <div class="chart-tooltip">${hx(fmtN(total))}</div>
        <div class="chart-bar" style="height:${barH}px;${isCur?'box-shadow:0 0 12px rgba(194,247,75,.3)':''}">
          ${segs || `<div style="height:${Math.max(barH,2)}px;background:rgba(255,255,255,.06)"></div>`}
        </div>
      </div>
      <span class="chart-lbl" style="${isCur?'color:var(--lime);font-weight:700':''}">${mes}</span>
    </div>`;
  }).join('');

  // Tooltips on hover
  el.querySelectorAll('.chart-col').forEach(col => {
    const tip = col.querySelector('.chart-tooltip');
    col.addEventListener('mouseenter', () => { if(tip) tip.style.display='block'; });
    col.addEventListener('mouseleave', () => { if(tip) tip.style.display='none'; });
  });
}

export function renderChartLegend() {
  const el = document.getElementById('chart-legend');
  if (!el) return;
  const topBrands = Object.entries(BY_BRAND_YEAR)
    .filter(([,v]) => v.reduce((s,n)=>s+n,0) > 0)
    .sort((a,b) => b[1].reduce((s,n)=>s+n,0) - a[1].reduce((s,n)=>s+n,0))
    .slice(0,6);

  el.innerHTML = topBrands.map(([brand]) => {
    const col = BRAND_COLORS[brand] || '#7c827c';
    return `<span class="chart-legend-item"><span class="chart-legend-dot" style="background:${col}"></span>${hx(brand)}</span>`;
  }).join('');
}
