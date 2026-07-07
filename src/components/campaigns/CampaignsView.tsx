import { useState } from 'react';
import { BRAND_COLORS, BRAND_CODES, MESSAGES_OBJECTIVES } from '@/config/brands';
import { fmtN, fmtARS } from '@/utils/formatters';
import type { CampaignData, StatusFilter } from '@/types';

const STATUS_CFG: Record<string, { label: string; color: string }> = {
  ACTIVE:         { label: 'Activa',          color: '#4ade80' },
  PAUSED:         { label: 'Pausada',         color: '#facc15' },
  ACCOUNT_PAUSED: { label: 'Cuenta pausada',  color: '#f87171' },
  ACCOUNT_ISSUE:  { label: 'Error de cuenta', color: '#f87171' },
  WITH_ISSUES:    { label: 'Con errores',     color: '#f97316' },
  DISAPPROVED:    { label: 'Desaprobada',     color: '#f87171' },
  PENDING_REVIEW: { label: 'En revisión',     color: '#94a3b8' },
  IN_PROCESS:     { label: 'Procesando',      color: '#94a3b8' },
  DELETED:        { label: 'Eliminada',       color: '#64748b' },
  ARCHIVED:       { label: 'Archivada',       color: '#64748b' },
};

interface Props {
  period: string;
  byCampaigns: Record<string, CampaignData>;
  byCampaignStatus: Record<string, string>;
  byCampaignObjective: Record<string, string>;
  campBrandFilter: string;
  campStatusFilter: StatusFilter;
  campSearch: string;
  onBrandFilter: (b: string) => void;
  onStatusFilter: (f: StatusFilter) => void;
  onSearch: (q: string) => void;
}

export function CampaignsView({
  period, byCampaigns, byCampaignStatus, byCampaignObjective,
  campBrandFilter, campStatusFilter, campSearch,
  onBrandFilter, onStatusFilter, onSearch,
}: Props) {
  const [openRows, setOpenRows] = useState<Set<string>>(new Set());

  function isMessagesCampaign(name: string) {
    const obj = byCampaignObjective[name];
    if (obj) return MESSAGES_OBJECTIVES.has(obj);
    return (byCampaigns[name]?.msgs ?? 0) > 0;
  }

  function isActive(name: string) {
    return byCampaignStatus[name] === 'ACTIVE';
  }

  function statusCfg(name: string) {
    const s = byCampaignStatus[name];
    return STATUS_CFG[s] ?? { label: s ?? 'Sin datos', color: '#94a3b8' };
  }

  const allEntries = Object.entries(byCampaigns);
  const brandsWithData = [...new Set(allEntries.map(([, v]) => v.brand).filter(Boolean))].sort() as string[];
  const msgEntries = allEntries.filter(([name]) => isMessagesCampaign(name));
  const totalCount  = msgEntries.length;
  const activeCount = msgEntries.filter(([name]) => isActive(name)).length;

  const filtered = msgEntries.filter(([name, v]) => {
    const matchBrand  = campBrandFilter === 'all' || v.brand === campBrandFilter;
    const matchSearch = !campSearch || name.toLowerCase().includes(campSearch.toLowerCase());
    const matchStatus = campStatusFilter === 'all' || isActive(name);
    return matchBrand && matchSearch && matchStatus;
  });

  const sorted = [...filtered].sort((a, b) => b[1].msgs - a[1].msgs);

  function toggleRow(id: string) {
    setOpenRows(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  const periodLabel = period === 'today' ? 'Hoy' : period === 'week' ? 'Últimos 7 días' : period === 'month' ? 'Este mes' : 'Este año';

  return (
    <div className="camp-view-inner">
      <div className="camp-view-hdr">
        <div>
          <div className="camp-view-title">Campañas</div>
          <div className="camp-view-sub">Performance por campaña · período: {periodLabel}</div>
        </div>
        <div className="camp-status-toggle">
          <button className={`camp-status-btn ${campStatusFilter === 'active' ? 'active' : ''}`} onClick={() => onStatusFilter('active')}>
            <span className="camp-status-dot" style={{ background: '#4ade80' }} />
            Activas <span className="camp-count-badge">{activeCount}</span>
          </button>
          <button className={`camp-status-btn ${campStatusFilter === 'all' ? 'active' : ''}`} onClick={() => onStatusFilter('all')}>
            Todas <span className="camp-count-badge">{totalCount}</span>
          </button>
        </div>
      </div>

      <div className="camp-filters">
        <button className={`camp-filter-btn ${campBrandFilter === 'all' ? 'active' : ''}`} onClick={() => onBrandFilter('all')}>
          Todas
        </button>
        {brandsWithData.map(brand => {
          const col    = BRAND_COLORS[brand] ?? '#7c827c';
          const code   = BRAND_CODES[brand] ?? brand.slice(0, 3).toUpperCase();
          const active = campBrandFilter === brand;
          return (
            <button
              key={brand}
              className={`camp-filter-btn ${active ? 'active' : ''}`}
              style={active ? { background: `${col}20`, color: col, borderColor: `${col}40` } : undefined}
              onClick={() => onBrandFilter(brand)}
            >
              <span style={{ fontSize: 10, fontWeight: 700 }}>{code}</span> {brand}
            </button>
          );
        })}
      </div>

      <div className="camp-search-wrap">
        <input
          className="camp-search"
          type="text"
          placeholder="Buscar campaña…"
          value={campSearch}
          onChange={e => onSearch(e.target.value)}
        />
        <span className="camp-count">{sorted.length} campaña{sorted.length !== 1 ? 's' : ''}</span>
      </div>

      <div className="camp-tbl">
        <div className="camp-tbl-head">
          <span style={{ paddingLeft: 26 }}>Campaña</span>
          <span>Marca</span>
          <span>Estado</span>
          <span className="right">Mensajes</span>
          <span className="right">Inversión</span>
          <span className="right">CPL</span>
        </div>
        <div className="camp-tbl-body">
          {sorted.length === 0 ? (
            <div style={{ padding: '32px 16px', color: 'var(--muted)', fontSize: 13, textAlign: 'center' }}>
              Sin campañas para este filtro y período
            </div>
          ) : sorted.map(([name, v], i) => {
            const col         = BRAND_COLORS[v.brand ?? ''] ?? '#7c827c';
            const code        = BRAND_CODES[v.brand ?? ''] ?? '—';
            const cpl         = v.msgs > 0 ? v.spend / v.msgs : 0;
            const rowId       = `c${i}`;
            const hasAccounts = Object.keys(v.accounts ?? {}).length > 0;
            const isOpen      = openRows.has(rowId);
            const sc          = statusCfg(name);

            return (
              <div key={name}>
                <div
                  className="camp-tbl-row"
                  style={{ cursor: hasAccounts ? 'pointer' : 'default' }}
                  onClick={() => hasAccounts && toggleRow(rowId)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
                    {hasAccounts
                      ? <span style={{ fontSize: 9, color: 'var(--muted)', flexShrink: 0, transition: 'transform .15s', transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}>▶</span>
                      : <span style={{ width: 13, flexShrink: 0 }} />
                    }
                    <span className="camp-name" title={name}>{name}</span>
                  </div>
                  <div><span className="camp-chip" style={{ color: col, background: `${col}18` }}>{code}</span></div>
                  <div>
                    <span className="camp-status-badge" style={{ color: sc.color, background: `${sc.color}18` }}>
                      <span style={{ width: 6, height: 6, borderRadius: 99, background: sc.color, display: 'inline-block', marginRight: 4, flexShrink: 0 }} />
                      {sc.label}
                    </span>
                  </div>
                  <span className="camp-mono">{fmtN(v.msgs)}</span>
                  <span className="camp-mono">{fmtARS(v.spend)}</span>
                  <span className="camp-mono" style={{ color: cpl > 0 ? 'var(--text2)' : 'var(--muted)' }}>
                    {cpl > 0 ? fmtARS(cpl) : '—'}
                  </span>
                </div>
                {hasAccounts && isOpen && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '10px 12px 12px 38px', background: 'rgba(255,255,255,.018)', borderBottom: '1px solid rgba(255,255,255,.04)' }}>
                    {Object.entries(v.accounts ?? {}).map(([accName, av]) => (
                      <div key={accName} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ width: 7, height: 7, borderRadius: 99, background: av.color, flexShrink: 0 }} />
                        <span style={{ fontSize: 11.5, color: 'var(--text3)', flex: 1 }}>{accName}</span>
                        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'var(--text2)' }}>{fmtN(av.msgs)} msgs</span>
                        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'var(--muted)', minWidth: 80, textAlign: 'right' }}>{fmtARS(av.spend)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
