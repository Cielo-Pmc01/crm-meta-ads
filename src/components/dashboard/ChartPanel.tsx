import { useState } from 'react';
import { MESES, BRAND_COLORS } from '@/config/brands';
import { fmtN } from '@/utils/formatters';
import type { AccountData } from '@/types';

interface Props {
  accounts: AccountData[];
  byBrandYear: Record<string, number[]>;
}

export function ChartPanel({ accounts, byBrandYear }: Props) {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  if (!accounts.length) {
    return <div style={{ color: 'var(--muted)', padding: 12, fontSize: 12 }}>Sin datos</div>;
  }

  const brands = Object.keys(byBrandYear);
  const monthTotals = new Array(12).fill(0) as number[];
  for (const brand of brands) {
    for (let m = 0; m < 12; m++) {
      monthTotals[m] += (byBrandYear[brand]?.[m] ?? 0);
    }
  }
  const maxMonth  = Math.max(...monthTotals, 1);
  const curMonth  = new Date().getMonth();

  return (
    <div id="chart-wrap" className="chart-wrap">
      {MESES.map((mes, m) => {
        const total  = monthTotals[m];
        const barH   = Math.round((total / maxMonth) * 160);
        const isCur  = m === curMonth;
        const isFuture = m > curMonth;

        const segs = brands
          .filter(b => (byBrandYear[b]?.[m] ?? 0) > 0)
          .map(b => {
            const v    = byBrandYear[b][m];
            const segH = Math.round((v / maxMonth) * 160);
            const col  = BRAND_COLORS[b] ?? '#7c827c';
            return <div key={b} className="chart-seg" style={{ height: segH, background: col, flexShrink: 0 }} />;
          });

        return (
          <div
            key={mes}
            className="chart-col"
            style={{ opacity: isFuture ? 0.35 : 1 }}
            onMouseEnter={() => setHoveredMonth(m)}
            onMouseLeave={() => setHoveredMonth(null)}
          >
            <div className="chart-col-inner">
              {hoveredMonth === m && (
                <div className="chart-tooltip">{fmtN(total)}</div>
              )}
              <div
                className="chart-bar"
                style={{ height: barH, boxShadow: isCur ? '0 0 12px rgba(194,247,75,.3)' : undefined }}
              >
                {segs.length > 0 ? segs : (
                  <div style={{ height: Math.max(barH, 2), background: 'rgba(255,255,255,.06)' }} />
                )}
              </div>
            </div>
            <span className="chart-lbl" style={isCur ? { color: 'var(--lime)', fontWeight: 700 } : undefined}>
              {mes}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function ChartLegend({ byBrandYear }: { byBrandYear: Record<string, number[]> }) {
  const topBrands = Object.entries(byBrandYear)
    .filter(([, v]) => v.reduce((s, n) => s + n, 0) > 0)
    .sort((a, b) => b[1].reduce((s, n) => s + n, 0) - a[1].reduce((s, n) => s + n, 0))
    .slice(0, 6);

  return (
    <div id="chart-legend" className="chart-legend">
      {topBrands.map(([brand]) => {
        const col = BRAND_COLORS[brand] ?? '#7c827c';
        return (
          <span key={brand} className="chart-legend-item">
            <span className="chart-legend-dot" style={{ background: col }} />
            {brand}
          </span>
        );
      })}
    </div>
  );
}
