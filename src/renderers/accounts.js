import { ACCOUNTS } from '../constants.js';
import { fmtARS, fmtBRL, fmtN, hx } from '../formatters.js';

export function renderAccounts() {
  const el = document.getElementById('acc-list');
  if (!el) return;
  if (!ACCOUNTS.length) { el.innerHTML = '<div style="color:var(--muted);font-size:12px;padding:12px">Sin datos</div>'; return; }

  const maxSpend = Math.max(...ACCOUNTS.map(a => a.spend), 1);

  el.innerHTML = ACCOUNTS.map(acc => {
    const spendFmt = acc.currency === 'BRL' ? fmtBRL(acc.spend) : fmtARS(acc.spend);
    const statusCls = acc.status === 'ACTIVE' ? 'color:#4ade80;background:rgba(74,222,128,.1)' : 'color:#f87171;background:rgba(248,113,113,.1)';
    const dotCls = acc.status === 'ACTIVE' ? 'background:#4ade80' : 'background:#f87171';
    const statusTxt = acc.status === 'ACTIVE' ? 'Activa' : (acc.status === 'PAUSED' ? 'Pausada' : 'Inactiva');
    const barPct = maxSpend > 0 ? Math.round((acc.spend / maxSpend) * 100) : 0;
    const initials = acc.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();

    return `
    <div class="acc-item">
      <div class="acc-top">
        <div class="acc-avatar" style="background:${acc.color}18;color:${acc.color}">${hx(initials)}</div>
        <div class="acc-info">
          <span class="acc-name">${hx(acc.name)}</span>
          <span class="acc-cur">${hx(acc.currency)}</span>
        </div>
        <span class="acc-status" style="${statusCls}">
          <span class="acc-status-dot" style="${dotCls}"></span>
          ${hx(statusTxt)}
        </span>
      </div>
      <div class="acc-row2">
        <div class="acc-gasto">
          <span class="acc-gasto-lbl">Inversión</span>
          <span class="acc-gasto-val" style="color:${acc.color}">${hx(spendFmt)}</span>
        </div>
        <div class="acc-stats">
          <div class="acc-stat">
            <span class="acc-stat-lbl">Mensajes</span>
            <span class="acc-stat-val">${fmtN(acc.msgs)}</span>
          </div>
          <div class="acc-stat">
            <span class="acc-stat-lbl">CTR</span>
            <span class="acc-stat-val">${acc.impr > 0 ? ((acc.clicks/acc.impr)*100).toFixed(1)+'%' : '—'}</span>
          </div>
        </div>
      </div>
      <div class="acc-bar-bg"><div class="acc-bar-fill" style="width:${barPct}%;background:${acc.color}"></div></div>
    </div>`;
  }).join('');
}
