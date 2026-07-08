-- =============================================================================
-- Migración 005 — Tabla de métricas mensuales (histórico para gráfico anual)
-- =============================================================================
-- metrics_daily solo tiene datos desde que arrancó el sync diario (2026-07-08 en
-- adelante). Para el gráfico "Mensajes por mes" (acumulado del año en curso) hace
-- falta un histórico mensual retroactivo, que Meta sí puede dar vía time_range por
-- mes (no por día). Se guarda en una tabla separada, más liviana, con grain
-- (año, mes, cuenta, campaña) en vez de por día.
--
-- Poblada por el workflow n8n "MetaAds - Backfill Mensual" — reejecutable (upsert),
-- sirve tanto para el backfill inicial como para refrescos mensuales futuros.
--
-- Aplicada directo vía Supabase MCP execute_sql el 2026-07-08 (sesión 3).
-- =============================================================================

create table if not exists meta_ads.metrics_monthly (
  id bigserial primary key,
  year integer not null,
  month integer not null,
  account_id text not null,
  campaign_name text not null,
  brand text,
  spend numeric(12,2) not null default 0,
  messages integer not null default 0,
  impressions integer not null default 0,
  clicks integer not null default 0,
  synced_at timestamptz not null default now(),
  unique (year, month, account_id, campaign_name)
);

create index if not exists metrics_monthly_year_idx on meta_ads.metrics_monthly (year);
create index if not exists metrics_monthly_brand_idx on meta_ads.metrics_monthly (brand);

alter table meta_ads.metrics_monthly enable row level security;

drop policy if exists "monthly_read_authenticated" on meta_ads.metrics_monthly;
create policy "monthly_read_authenticated"
  on meta_ads.metrics_monthly for select
  to authenticated
  using (true);

grant select on meta_ads.metrics_monthly to authenticated;
grant all on meta_ads.metrics_monthly to service_role;
grant all on meta_ads.metrics_monthly_id_seq to service_role;
