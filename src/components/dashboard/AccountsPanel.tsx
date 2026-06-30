import { fmtARS, fmtBRL, fmtN } from '@/utils/formatters';
import type { AccountData } from '@/types';

interface Props {
  accounts: AccountData[];
}

export function AccountsPanel({ accounts }: Props) {
  if (!accounts.length) {
    return <div style={{ color: 'var(--muted)', fontSize: 12, padding: 12 }}>Sin datos</div>;
  }

  const maxSpend = Math.max(...accounts.map(a => a.spend), 1);

  return (
    <div id="acc-list" className="acc-list">
      {accounts.map(acc => {
        const spendFmt  = acc.currency === 'BRL' ? fmtBRL(acc.spend) : fmtARS(acc.spend);
        const isActive  = acc.status === 'ACTIVE';
        const isPaused  = acc.status === 'PAUSED';
        const isUnknown = acc.status === 'UNKNOWN';

        const dotColor  = isActive ? '#4ade80' : isPaused ? '#facc15' : isUnknown ? '#94a3b8' : '#f87171';
        const statusStyle = isActive
          ? { color: '#4ade80', background: 'rgba(74,222,128,.1)' }
          : isPaused
            ? { color: '#facc15', background: 'rgba(250,204,21,.1)' }
            : isUnknown
              ? { color: '#94a3b8', background: 'rgba(148,163,184,.1)' }
              : { color: '#f87171', background: 'rgba(248,113,113,.1)' };

        const label    = acc.statusLabel || (isActive ? 'Activa' : isPaused ? 'Pausada' : isUnknown ? 'Sin datos' : 'Inactiva');
        const barPct   = Math.round((acc.spend / maxSpend) * 100);
        const initials = acc.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

        return (
          <div key={acc.id} className="acc-item">
            <div className="acc-top">
              <div className="acc-avatar" style={{ background: `${acc.color}18`, color: acc.color }}>{initials}</div>
              <div className="acc-info">
                <span className="acc-name">{acc.name}</span>
                <span className="acc-cur">{acc.currency}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 }}>
                <span className="acc-status" style={statusStyle}>
                  <span className="acc-status-dot" style={{ background: dotColor }} />
                  {label}
                </span>
                {acc.statusNote && (
                  <span style={{ fontSize: 10, color: 'var(--muted)', maxWidth: 110, textAlign: 'right', lineHeight: 1.3 }}>
                    {acc.statusNote}
                  </span>
                )}
              </div>
            </div>
            <div className="acc-row2">
              <div className="acc-gasto">
                <span className="acc-gasto-lbl">Inversión</span>
                <span className="acc-gasto-val" style={{ color: acc.color }}>{spendFmt}</span>
              </div>
              <div className="acc-stats">
                <div className="acc-stat">
                  <span className="acc-stat-lbl">Mensajes</span>
                  <span className="acc-stat-val">{fmtN(acc.msgs)}</span>
                </div>
                <div className="acc-stat">
                  <span className="acc-stat-lbl">CTR</span>
                  <span className="acc-stat-val">
                    {acc.impr > 0 ? `${((acc.clicks / acc.impr) * 100).toFixed(1)}%` : '—'}
                  </span>
                </div>
              </div>
            </div>
            <div className="acc-bar-bg">
              <div className="acc-bar-fill" style={{ width: `${barPct}%`, background: acc.color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
