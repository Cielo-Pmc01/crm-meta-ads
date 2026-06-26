import { ACCOUNTS } from '../constants.js';
import { fmtN, fmtARS, sparkPath, hx } from '../formatters.js';

export function renderKPIs() {
  const el = document.getElementById('kpi-grid');
  if (!el) return;

  const totalMsgs   = ACCOUNTS.reduce((s,a) => s + a.msgs, 0);
  const totalSpendARS = ACCOUNTS.filter(a=>a.currency==='ARS').reduce((s,a)=>s+a.spend,0);
  const totalSpendBRL = ACCOUNTS.filter(a=>a.currency==='BRL').reduce((s,a)=>s+a.spend,0);
  const totalImpr   = ACCOUNTS.reduce((s,a) => s + a.impr, 0);
  const totalClicks = ACCOUNTS.reduce((s,a) => s + a.clicks, 0);
  const ctr         = totalImpr > 0 ? ((totalClicks/totalImpr)*100).toFixed(1) : '0.0';

  // Monthly sparklines (sum across accounts)
  const monthlyMsgs = new Array(12).fill(0);
  for (const acc of ACCOUNTS) {
    for (let m = 0; m < 12; m++) monthlyMsgs[m] += (acc.monthlyMsgs?.[m] || 0);
  }
  const monthlySpendARS = new Array(12).fill(0);
  for (const acc of ACCOUNTS.filter(a=>a.currency==='ARS')) {
    for (let m = 0; m < 12; m++) monthlySpendARS[m] += (acc.monthlySpend?.[m] || 0);
  }

  const spendLbl = totalSpendBRL > 0
    ? `${fmtARS(totalSpendARS)} + R$${fmtN(totalSpendBRL)}`
    : fmtARS(totalSpendARS);

  el.innerHTML = `
    ${kpiCard('Mensajes totales', fmtN(totalMsgs), '#2fe6b0', '+12%', sparkPath(monthlyMsgs), 'Período seleccionado')}
    ${kpiCard('Inversión ARS', fmtARS(totalSpendARS), '#c2f74b', '', sparkPath(monthlySpendARS), totalSpendBRL>0?`+ R$${fmtN(totalSpendBRL)} BR`:'Período seleccionado')}
    ${kpiCard('Impresiones', fmtN(totalImpr), '#5b9dff', '', sparkPath(new Array(12).fill(totalImpr/12).map((_,i)=>totalImpr/12*(0.7+i*0.025))), 'Período seleccionado')}
    ${kpiCard('CTR', ctr+'%', '#ff8a4c', '', null, `${fmtN(totalClicks)} clicks`)}
  `;
}

function kpiCard(label, val, color, delta, spark, sub) {
  return `
  <div class="kpi-card">
    <div class="kpi-top">
      <span class="kpi-label">${hx(label)}</span>
      <span class="kpi-dot" style="background:${color}"></span>
    </div>
    <div class="kpi-mid">
      <span class="kpi-val" style="color:${color}">${hx(val)}</span>
      ${spark ? `<svg width="64" height="22" style="opacity:.6"><polyline points="${spark}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>` : '<span></span>'}
    </div>
    <div class="kpi-bot">
      ${delta ? `<span class="kpi-delta" style="background:${color}1a;color:${color}">${hx(delta)}</span>` : ''}
      <span class="kpi-sub">${hx(sub)}</span>
    </div>
  </div>`;
}
