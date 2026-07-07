-- =============================================================================
-- Migración 001 — Inicialización "Plataforma ecosistema meta" (TM Platform)
-- =============================================================================
-- Proyecto Supabase dedicado, pensado como plataforma compartida del ecosistema TM
-- (ver planes/2026-07-07-crm-meta-ads-arquitectura-n8n.md):
--   - schema `platform` → usuarios/roles compartidos entre herramientas (Meta Ads,
--     y a futuro CRM CM cuando ese proyecto llegue a datos reales).
--   - schema `meta_ads` → datos de campañas de Meta Ads.
--
-- Aplicar desde el SQL Editor de Supabase:
--   https://supabase.com/dashboard/project/jvudavpopxsguiemtrkk/sql/new
--
-- Después de aplicar, exponer los schemas en:
--   Settings → API → "Exposed schemas" → agregar `platform` y `meta_ads`
-- =============================================================================

-- ============================================================
-- SCHEMA: platform — usuarios y roles compartidos
-- ============================================================
create schema if not exists platform;

do $$ begin
  create type platform.user_role as enum ('admin', 'viewer', 'cm');
exception when duplicate_object then null; end $$;

-- admin = Cielo (detalle completo) · viewer = SP (vista curada) · cm = Luciana (futuro, CRM CM)
create table if not exists platform.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  role platform.user_role not null default 'viewer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists platform_users_role_idx on platform.users (role);

-- Trigger: crear perfil automático al registrarse (rol 'viewer' por default;
-- Cielo se promueve a 'admin' manualmente la primera vez, ver nota al final).
create or replace function platform.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into platform.users (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_platform on auth.users;
create trigger on_auth_user_created_platform
  after insert on auth.users
  for each row execute function platform.handle_new_auth_user();

create or replace function platform.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists users_touch_updated on platform.users;
create trigger users_touch_updated
  before update on platform.users
  for each row execute function platform.touch_updated_at();

alter table platform.users enable row level security;

drop policy if exists "users_read_own" on platform.users;
create policy "users_read_own"
  on platform.users for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "users_read_admin" on platform.users;
create policy "users_read_admin"
  on platform.users for select
  to authenticated
  using (
    exists (select 1 from platform.users u where u.id = auth.uid() and u.role = 'admin')
  );

drop policy if exists "users_update_admin" on platform.users;
create policy "users_update_admin"
  on platform.users for update
  to authenticated
  using (
    exists (select 1 from platform.users u where u.id = auth.uid() and u.role = 'admin')
  );

grant usage on schema platform to anon, authenticated, service_role;
grant select on platform.users to authenticated;
grant all on platform.users to service_role;

-- ============================================================
-- SCHEMA: meta_ads — datos de campañas
-- ============================================================
create schema if not exists meta_ads;

-- Fact table: snapshot diario por cuenta/campaña/anuncio.
-- Grain = 1 fila por día + cuenta + campaña + anuncio. `ad_name` puede quedar
-- null si a futuro se guarda también un nivel agregado por campaña.
create table if not exists meta_ads.metrics_daily (
  id bigserial primary key,
  metric_date date not null,
  account_id text not null,
  campaign_name text not null,
  ad_name text,
  brand text,
  spend numeric(12,2) not null default 0,
  messages integer not null default 0,
  impressions integer not null default 0,
  clicks integer not null default 0,
  synced_at timestamptz not null default now(),
  unique (metric_date, account_id, campaign_name, ad_name)
);

create index if not exists metrics_daily_date_idx on meta_ads.metrics_daily (metric_date);
create index if not exists metrics_daily_brand_idx on meta_ads.metrics_daily (brand);
create index if not exists metrics_daily_account_idx on meta_ads.metrics_daily (account_id);

-- Config: qué métricas ve el rol 'viewer' (SP). Cielo la administra a mano.
-- Ver contexto/meta-ads/metricas-clave.md para el detalle de cada métrica.
create table if not exists meta_ads.sp_visible_metrics (
  metric_key text primary key,
  label text not null,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into meta_ads.sp_visible_metrics (metric_key, label, enabled) values
  ('spend', 'Inversión', false),
  ('messages', 'Mensajes', false),
  ('cpl', 'CPL', false),
  ('impressions', 'Impresiones', false),
  ('clicks', 'Clics', false)
on conflict (metric_key) do nothing;

alter table meta_ads.metrics_daily enable row level security;
alter table meta_ads.sp_visible_metrics enable row level security;

-- Lectura: cualquier usuario autenticado de la plataforma. La curación real para
-- el rol 'viewer' la aplica el workflow n8n "MetaAds - API" antes de responder al
-- frontend (lee sp_visible_metrics y arma un JSON acotado) — no hay datos privados
-- por usuario acá, es un solo dataset compartido de la empresa.
drop policy if exists "metrics_read_authenticated" on meta_ads.metrics_daily;
create policy "metrics_read_authenticated"
  on meta_ads.metrics_daily for select
  to authenticated
  using (true);

drop policy if exists "sp_config_read_authenticated" on meta_ads.sp_visible_metrics;
create policy "sp_config_read_authenticated"
  on meta_ads.sp_visible_metrics for select
  to authenticated
  using (true);

drop policy if exists "sp_config_write_admin" on meta_ads.sp_visible_metrics;
create policy "sp_config_write_admin"
  on meta_ads.sp_visible_metrics for update
  to authenticated
  using (
    exists (select 1 from platform.users u where u.id = auth.uid() and u.role = 'admin')
  );

grant usage on schema meta_ads to anon, authenticated, service_role;
grant select on meta_ads.metrics_daily to authenticated;
grant select, update on meta_ads.sp_visible_metrics to authenticated;
grant all on meta_ads.metrics_daily to service_role;
grant all on meta_ads.sp_visible_metrics to service_role;
grant all on all sequences in schema meta_ads to service_role;

-- =============================================================================
-- Después de correr esto:
-- 1. Settings → API → Exposed schemas → agregar `platform` y `meta_ads`.
-- 2. Cielo se loguea una vez (Supabase Auth) para que el trigger cree su fila en
--    platform.users con rol 'viewer' por default, y después promueve su propia
--    fila a 'admin' a mano:
--      update platform.users set role = 'admin' where email = 'tu-email@...';
-- 3. Verificar:
--      select schemaname, tablename from pg_tables where schemaname in ('platform','meta_ads');
-- =============================================================================
