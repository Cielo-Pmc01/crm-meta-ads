-- =============================================================================
-- Migración 004 — Nombre y moneda de cuenta en tiempo real desde Meta
-- =============================================================================
-- Antes, el nombre y la moneda de cada cuenta publicitaria estaban hardcodeados
-- en dos lugares distintos (el workflow "MetaAds - Sync" y el webhook "MetaAds - API"),
-- duplicando la config y arriesgando que quedaran desactualizados si Cielo renombra
-- una cuenta o cambia de moneda en Meta. Ahora se traen reales de la API de Meta y
-- se guardan acá, como el resto de los campos de estado.
--
-- Aplicada directo vía Supabase MCP execute_sql el 2026-07-08 (sesión 3).
-- =============================================================================

alter table meta_ads.metrics_daily
  add column if not exists account_name text,
  add column if not exists account_currency text;
