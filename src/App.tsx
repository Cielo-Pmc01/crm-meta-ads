import { useEffect, useRef } from 'react';
import { useStore } from '@/store';
import { useAuthStore } from '@/store/auth';
import { loadAll, exportCSV } from '@/services/metaApi';
import { PERIODS } from '@/config/brands';
import { LoginScreen } from '@/components/auth/LoginScreen';

import { KPIGrid }          from '@/components/dashboard/KPIGrid';
import { AccountsPanel }    from '@/components/dashboard/AccountsPanel';
import { ChartPanel, ChartLegend } from '@/components/dashboard/ChartPanel';
import { BrandsPanel }      from '@/components/dashboard/BrandsPanel';
import { ExcursionsPanel }  from '@/components/dashboard/ExcursionsPanel';
import { CampaignsTable }   from '@/components/dashboard/CampaignsTable';
import { CampaignsView }    from '@/components/campaigns/CampaignsView';
import { BrandDrawer }      from '@/components/drawer/BrandDrawer';

export function App() {
  const {
    period, view, sortKey, sortDir, drawer, isLoading,
    campBrandFilter, campStatusFilter, campSearch, data,
    setPeriod, setView, toggleSort, openDrawer, closeDrawer,
    setCampBrandFilter, setCampStatusFilter, setCampSearch,
    setLoading, setData,
  } = useStore();

  const { status, session, profile, signOut } = useAuthStore();

  const syncInfoRef = useRef<HTMLSpanElement>(null);

  async function refresh(p = period) {
    if (!session) return;
    setLoading(true);
    const btn = document.getElementById('sync-btn') as HTMLButtonElement | null;
    if (btn) { btn.disabled = true; btn.textContent = 'Actualizando…'; }
    try {
      const result = await loadAll(p, session.access_token);
      setData(result);
      if (syncInfoRef.current) {
        syncInfoRef.current.textContent = 'Actualizado ' + new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
      }
    } catch (err) {
      console.error('Error cargando datos:', err);
    } finally {
      setLoading(false);
      if (btn) { btn.disabled = false; btn.textContent = '↻ Actualizar'; }
    }
  }

  useEffect(() => { void refresh(period); }, [period, session]);

  if (status === 'loading') {
    return (
      <div className="loading-overlay">
        <div className="loading-spinner" />
        <div className="loading-text">Cargando…</div>
      </div>
    );
  }

  if (status === 'signedOut') {
    return <LoginScreen />;
  }

  const isDash = view === 'dashboard';
  const p = PERIODS.find(x => x.key === period) ?? PERIODS[2];
  const since = p.since();
  const until = p.until();
  const dateText = since === until ? since : `${since} → ${until}`;

  const accounts      = data?.accounts ?? [];
  const byBrandPeriod = data?.byBrandPeriod ?? {};
  const byBrandYear   = data?.byBrandYear ?? {};
  const byExcursion   = data?.byExcursion ?? {};
  const byCampaigns   = data?.byCampaigns ?? {};
  const byCampaignStatus    = data?.byCampaignStatus ?? {};
  const byCampaignObjective = data?.byCampaignObjective ?? {};

  return (
    <>
      {isLoading && (
        <div className="loading-overlay">
          <div className="loading-spinner" />
          <div className="loading-text">Conectando con Meta…</div>
        </div>
      )}

      {drawer && data && (
        <BrandDrawer
          brand={drawer}
          data={byBrandPeriod[drawer] ?? { msgs: 0, spend: 0, impr: 0, clicks: 0 }}
          byExcursion={byExcursion}
          onClose={closeDrawer}
        />
      )}

      <div className="shell">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />

        <div className="content">
          {/* HEADER */}
          <header className="hdr">
            <div className="hdr-left">
              <div className="logo">
                <div className="logo-icon"><div className="logo-diamond" /></div>
                <div className="logo-text">
                  <span className="logo-name">Cielo Ads</span>
                  <span className="logo-sub">Meta Campaign Hub</span>
                </div>
              </div>
              <nav className="nav-pills">
                <button className={`nav-pill ${isDash ? 'active' : ''}`} onClick={() => setView('dashboard')}>Dashboard</button>
                <button className={`nav-pill ${!isDash ? 'active' : ''}`} onClick={() => setView('campaigns')}>Campañas</button>
              </nav>
            </div>
            <div className="hdr-right">
              <span id="sync-info" className="sync-info" ref={syncInfoRef}>—</span>
              <button id="sync-btn" className="sync-btn" onClick={() => refresh()}>↻ Actualizar</button>
              <button
                className="export-btn"
                onClick={() => data && exportCSV(data, period)}
              >
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                  <path d="M12 16V4M6 10l6 6 6-6M4 20h16" />
                </svg>
                Exportar CSV
              </button>
              <button
                className="sync-btn"
                title={`${profile?.email ?? session?.user.email ?? ''} · ${profile?.role ?? 'viewer'}`}
                onClick={() => void signOut()}
              >
                Salir
              </button>
              <div className="avatar" title={profile?.email ?? session?.user.email ?? ''}>
                {(profile?.full_name || profile?.email || session?.user.email || '??')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
            </div>
          </header>

          {/* SUB-HEADER */}
          <div className="sub-hdr">
            <div>
              <div className="sub-hdr-title">Performance de Campañas</div>
              <div className="sub-hdr-sub">Adventure Center · {Object.keys(PERIODS).length > 0 ? '16' : '14'} marcas · 4 cuentas publicitarias</div>
            </div>
            <div className="sub-hdr-right">
              <div className="date-pill">
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span className="date-text">{dateText}</span>
              </div>
              <div className="ctrl-group">
                <span className="ctrl-label">Período</span>
                <div className="seg-wrap">
                  {PERIODS.map(pp => (
                    <button
                      key={pp.key}
                      className={`seg-btn ${period === pp.key ? 'active' : ''}`}
                      onClick={() => setPeriod(pp.key)}
                    >
                      {pp.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* CAMPAIGNS VIEW */}
          {!isDash && (
            <div id="campaigns-view">
              <CampaignsView
                period={period}
                byCampaigns={byCampaigns}
                byCampaignStatus={byCampaignStatus}
                byCampaignObjective={byCampaignObjective}
                campBrandFilter={campBrandFilter}
                campStatusFilter={campStatusFilter}
                campSearch={campSearch}
                onBrandFilter={setCampBrandFilter}
                onStatusFilter={setCampStatusFilter}
                onSearch={setCampSearch}
              />
            </div>
          )}

          {/* DASHBOARD */}
          {isDash && (
            <>
              <KPIGrid accounts={accounts} />

              <div className="panels-top">
                <div className="panel-acc">
                  <div className="card">
                    <div className="card-hdr">
                      <div>
                        <div className="card-title">Cuentas publicitarias</div>
                        <div className="card-sub">Estado y gasto por cuenta</div>
                      </div>
                      <span className="card-badge">{accounts.length}</span>
                    </div>
                    <AccountsPanel accounts={accounts} />
                  </div>
                </div>

                <div className="panel-chart">
                  <div className="card">
                    <div className="card-hdr">
                      <div>
                        <div className="card-title">Mensajes por mes</div>
                        <div className="card-sub">Acumulado año en curso</div>
                      </div>
                      <ChartLegend byBrandYear={byBrandYear} />
                    </div>
                    <ChartPanel accounts={accounts} byBrandYear={byBrandYear} />
                  </div>
                </div>

                <div className="panel-brands">
                  <div className="card">
                    <div className="card-hdr">
                      <div>
                        <div className="card-title">Mensajes por marca</div>
                        <div className="card-sub">Período seleccionado</div>
                      </div>
                    </div>
                    <BrandsPanel byBrandPeriod={byBrandPeriod} onBrandClick={openDrawer} />
                  </div>
                </div>
              </div>

              <div className="panels-bottom">
                <div className="panel-exc">
                  <div className="card">
                    <div className="card-hdr">
                      <div>
                        <div className="card-title">Top excursiones</div>
                        <div className="card-sub">Por mensajes generados</div>
                      </div>
                    </div>
                    <ExcursionsPanel byExcursion={byExcursion} />
                  </div>
                </div>

                <div className="panel-table">
                  <div className="card">
                    <div className="card-hdr">
                      <div>
                        <div className="card-title">Detalle de campañas</div>
                        <div className="card-sub">Mensajes · Inversión · CPL</div>
                      </div>
                    </div>
                    <CampaignsTable
                      byCampaigns={byCampaigns}
                      byBrandPeriod={byBrandPeriod}
                      sortKey={sortKey}
                      sortDir={sortDir}
                      onSort={toggleSort}
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
