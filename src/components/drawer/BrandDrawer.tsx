import { BRAND_COLORS, BRAND_CODES } from '@/config/brands';
import { fmtN, fmtARS } from '@/utils/formatters';
import type { BrandStats, ExcursionData } from '@/types';

interface Props {
  brand: string;
  data: BrandStats;
  byExcursion: Record<string, ExcursionData>;
  onClose: () => void;
}

export function BrandDrawer({ brand, data, byExcursion, onClose }: Props) {
  const col  = BRAND_COLORS[brand] ?? '#7c827c';
  const code = BRAND_CODES[brand] ?? brand.slice(0, 3).toUpperCase();

  const excRows = Object.entries(byExcursion)
    .filter(([, v]) => v.brand === brand && v.msgs > 0)
    .sort((a, b) => b[1].msgs - a[1].msgs);

  const maxExcMsgs = Math.max(...excRows.map(([, v]) => v.msgs), 1);

  return (
    <div className="drawer-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="drawer-panel" onClick={e => e.stopPropagation()}>
        <div className="drawer-hdr">
          <span className="drawer-chip" style={{ background: `${col}18`, color: col }}>{code}</span>
          <div className="drawer-info">
            <span className="drawer-name">{brand}</span>
            <span className="drawer-sub-txt">Detalle de marca</span>
          </div>
          <button className="drawer-x" onClick={onClose}>✕</button>
        </div>

        <div className="drawer-stats">
          <div className="drawer-stat">
            <div className="drawer-stat-lbl">Mensajes</div>
            <div className="drawer-stat-val" style={{ color: col }}>{fmtN(data.msgs)}</div>
          </div>
          <div className="drawer-stat">
            <div className="drawer-stat-lbl">Inversión</div>
            <div className="drawer-stat-val">{fmtARS(data.spend)}</div>
          </div>
          <div className="drawer-stat">
            <div className="drawer-stat-lbl">CPL</div>
            <div className="drawer-stat-val">{data.msgs > 0 ? fmtARS(data.spend / data.msgs) : '—'}</div>
          </div>
        </div>

        {excRows.length > 0 ? (
          <>
            <div className="drawer-exc-title">TOP EXCURSIONES</div>
            <div className="drawer-exc-list">
              {excRows.map(([exc, v]) => {
                const pct = Math.round((v.msgs / maxExcMsgs) * 100);
                return (
                  <div key={exc} className="drawer-exc-item">
                    <div className="drawer-exc-top">
                      <span className="drawer-exc-name">{exc}</span>
                      <span className="drawer-exc-msgs" style={{ color: col }}>{fmtN(v.msgs)}</span>
                    </div>
                    <div className="drawer-exc-bar">
                      <div className="drawer-exc-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div style={{ color: 'var(--muted)', fontSize: 12 }}>Sin excursiones detalladas para este período</div>
        )}
      </div>
    </div>
  );
}
