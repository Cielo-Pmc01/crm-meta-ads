import { useState } from 'react';
import { BRAND_COLORS, BRAND_CODES, TABLE_ROWS_INIT } from '@/config/brands';
import { fmtN, fmtARS } from '@/utils/formatters';
import type { CampaignData, BrandStats, SortKey, SortDir } from '@/types';

interface Props {
  byCampaigns: Record<string, CampaignData>;
  byBrandPeriod: Record<string, BrandStats>;
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
}

interface TableRow {
  name: string;
  brand: string;
  mensajes: number;
  inversion: number;
  cpl: number;
  accounts: CampaignData['accounts'];
}

export function CampaignsTable({ byCampaigns, byBrandPeriod, sortKey, sortDir, onSort }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [openRows, setOpenRows] = useState<Set<string>>(new Set());

  const campRows: TableRow[] = Object.entries(byCampaigns).map(([name, v]) => ({
    name,
    brand:    v.brand ?? '—',
    mensajes: v.msgs,
    inversion: v.spend,
    cpl:      v.msgs > 0 ? v.spend / v.msgs : 0,
    accounts: v.accounts,
  }));

  const allRows: TableRow[] = campRows.length > 0
    ? campRows
    : Object.entries(byBrandPeriod).map(([brand, v]) => ({
        name: brand, brand, mensajes: v.msgs, inversion: v.spend,
        cpl:  v.msgs > 0 ? v.spend / v.msgs : 0, accounts: {},
      }));

  const sorted = [...allRows].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1;
    const va  = (a[sortKey as keyof TableRow] as number) ?? 0;
    const vb  = (b[sortKey as keyof TableRow] as number) ?? 0;
    return (va < vb ? -1 : va > vb ? 1 : 0) * dir;
  });

  const visible = expanded ? sorted : sorted.slice(0, TABLE_ROWS_INIT);

  function toggleRow(id: string) {
    setOpenRows(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function arrow(k: SortKey) {
    if (sortKey !== k) return <span style={{ opacity: 0.3 }}>↕</span>;
    return sortDir === 'asc' ? '↑' : '↓';
  }

  if (!visible.length) {
    return <div style={{ padding: '20px 8px', color: 'var(--muted)', fontSize: 12 }}>Sin datos para el período</div>;
  }

  return (
    <>
      <div id="table-body">
        <div className="tbl-head">
          <span className="tbl-hcell no-sort" style={{ paddingLeft: 26 }}>Campaña</span>
          <span className="tbl-hcell no-sort">Marca</span>
          <span className="tbl-hcell right active" onClick={() => onSort('mensajes')}>Mensajes {arrow('mensajes')}</span>
          <span className="tbl-hcell right" onClick={() => onSort('inversion')}>Inversión {arrow('inversion')}</span>
          <span className="tbl-hcell right" onClick={() => onSort('cpl')}>CPL {arrow('cpl')}</span>
        </div>
        <div className="tbl-body">
          {visible.map((row, i) => {
            const col         = BRAND_COLORS[row.brand] ?? '#7c827c';
            const code        = BRAND_CODES[row.brand] ?? '—';
            const rowId       = `r${i}`;
            const hasAccounts = Object.keys(row.accounts).length > 0;
            const isOpen      = openRows.has(rowId);

            return (
              <div key={rowId}>
                <div
                  className="tbl-row"
                  style={{ cursor: hasAccounts ? 'pointer' : 'default' }}
                  onClick={() => hasAccounts && toggleRow(rowId)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
                    {hasAccounts
                      ? <span id={`row-arrow-${rowId}`} style={{ fontSize: 10, color: 'var(--muted)', flexShrink: 0, transition: 'transform .15s', transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}>▶</span>
                      : <span style={{ width: 14, flexShrink: 0 }} />
                    }
                    <span className="tbl-cell" title={row.name} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.name}</span>
                  </div>
                  <div className="tbl-tags"><span className="tbl-tag" style={{ color: col, background: `${col}18` }}>{code}</span></div>
                  <span className="tbl-mono">{fmtN(row.mensajes)}</span>
                  <span className="tbl-mono">{fmtARS(row.inversion)}</span>
                  <span className="tbl-cpl">{row.cpl > 0 ? fmtARS(row.cpl) : '—'}</span>
                </div>
                {hasAccounts && isOpen && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, padding: '8px 8px 10px 34px', background: 'rgba(255,255,255,.018)', borderBottom: '1px solid rgba(255,255,255,.04)' }}>
                    {Object.entries(row.accounts).map(([accName, av]) => (
                      <div key={accName} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ width: 8, height: 8, borderRadius: 99, background: av.color, flexShrink: 0 }} />
                        <span style={{ fontSize: 11.5, color: 'var(--text3)', flex: 1 }}>{accName}</span>
                        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'var(--text2)' }}>{fmtN(av.msgs)} msgs</span>
                        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'var(--muted)', minWidth: 72, textAlign: 'right' }}>{fmtARS(av.spend)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="ver-mas-wrap">
        {sorted.length > TABLE_ROWS_INIT && (
          <button className="ver-mas-btn" onClick={() => setExpanded(e => !e)}>
            {expanded ? '▲ Ver menos' : `Ver más (${sorted.length - TABLE_ROWS_INIT} más)`}
          </button>
        )}
      </div>
    </>
  );
}
