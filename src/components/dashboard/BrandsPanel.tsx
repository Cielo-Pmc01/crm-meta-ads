import { BRAND_COLORS, BRAND_CODES } from '@/config/brands';
import { fmtN } from '@/utils/formatters';
import type { BrandStats } from '@/types';

interface Props {
  byBrandPeriod: Record<string, BrandStats>;
  onBrandClick: (brand: string) => void;
}

export function BrandsPanel({ byBrandPeriod, onBrandClick }: Props) {
  const allBrands = Object.keys(BRAND_COLORS);
  const all = allBrands.map(brand => [brand, byBrandPeriod[brand] ?? { msgs: 0, spend: 0, impr: 0, clicks: 0 }] as [string, BrandStats]);

  const active   = all.filter(([, v]) => v.msgs > 0 || v.spend > 0).sort((a, b) => b[1].msgs - a[1].msgs);
  const inactive = all.filter(([, v]) => v.msgs === 0 && v.spend === 0);
  const maxMsgs  = Math.max(...active.map(([, v]) => v.msgs), 1);
  const total    = active.reduce((s, [, v]) => s + v.msgs, 0);

  return (
    <div id="brand-list" className="brand-list">
      {active.map(([brand, v], i) => {
        const col  = BRAND_COLORS[brand] ?? '#7c827c';
        const code = BRAND_CODES[brand] ?? brand.slice(0, 3).toUpperCase();
        const pct  = Math.round((v.msgs / maxMsgs) * 100);
        return (
          <div key={brand} className="brand-row" onClick={() => onBrandClick(brand)}>
            <span className="brand-rank">{i + 1}</span>
            <span className="brand-chip" style={{ background: `${col}18`, color: col }}>{code}</span>
            <div className="brand-info">
              <div className="brand-name-row">
                <span className="brand-name">{brand}</span>
                <span className="brand-msgs" style={{ color: col }}>{fmtN(v.msgs)}</span>
              </div>
              <div className="brand-bar">
                <div className="brand-bar-fill" style={{ width: `${pct}%`, background: col }} />
              </div>
            </div>
          </div>
        );
      })}

      {active.length > 0 && (
        <div className="brand-total-row">
          <span className="brand-total-lbl">Total mensajes</span>
          <span className="brand-total-val">{fmtN(total)}</span>
        </div>
      )}

      {inactive.length > 0 && (
        <details className="brand-inactive-details">
          <summary className="brand-inactive-summary">
            {inactive.length} marca{inactive.length !== 1 ? 's' : ''} sin actividad este período
          </summary>
          <div className="brand-inactive-list">
            {inactive.map(([brand]) => {
              const col  = BRAND_COLORS[brand] ?? '#7c827c';
              const code = BRAND_CODES[brand] ?? brand.slice(0, 3).toUpperCase();
              return (
                <div key={brand} className="brand-row brand-row-dim" onClick={() => onBrandClick(brand)}>
                  <span className="brand-rank" style={{ opacity: 0.3 }}>—</span>
                  <span className="brand-chip" style={{ background: `${col}0d`, color: `${col}60` }}>{code}</span>
                  <div className="brand-info">
                    <div className="brand-name-row">
                      <span className="brand-name" style={{ opacity: 0.4 }}>{brand}</span>
                      <span className="brand-msgs" style={{ opacity: 0.3 }}>0</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}
