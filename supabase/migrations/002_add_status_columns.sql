-- =============================================================================
-- Migración 002 — Columnas de estado de cuenta y campaña en metrics_daily
-- =============================================================================
-- Habilita paridad de features en el frontend (estado de cuenta, estado y
-- objetivo de campaña) que antes solo se obtenían con fetch directo a Meta
-- Graph API. Se agregan al fact table existente en vez de crear una tabla
-- de dimensión separada — a esta escala (4 cuentas, ~30 campañas) la
-- desnormalización es más simple que mantener un join.
--
-- Aplicada directo vía Supabase MCP execute_sql el 2026-07-08 (sesión 3).
-- Este archivo documenta el cambio para el historial del repo.
-- =============================================================================

alter table meta_ads.metrics_daily
  add column if not exists account_status text,
  add column if not exists account_status_label text,
  add column if not exists account_status_note text,
  add column if not exists campaign_status text,
  add column if not exists campaign_objective text;
