-- =============================================================================
-- Migración 008 — Arreglar recursión infinita en RLS de platform.users
-- =============================================================================
-- Bug preexistente encontrado el 2026-07-16 al probar el login real de
-- crm-cm: las policies users_read_admin / users_update_admin consultaban
-- platform.users desde su propia condición (EXISTS SELECT ... FROM
-- platform.users), lo que dispara recursión infinita en Postgres
-- (error 42P17) apenas se evalúa cualquier SELECT sobre la tabla con un
-- usuario autenticado — no solo para admins, cualquier lectura de la
-- propia fila (users_read_own) también fallaba porque Postgres evalúa
-- todas las policies permissivas del comando.
--
-- No era un bug de crm-cm: afecta a cualquier app que lea platform.users
-- estando logueada (incluido crm-meta-ads), simplemente no se había
-- notado antes.
--
-- Fix: función SECURITY DEFINER platform.is_admin() que bypassea RLS al
-- consultar la tabla desde adentro (patrón estándar de Supabase para
-- evitar recursión en policies que necesitan mirar la misma tabla).
--
-- Aplicada directo vía Supabase MCP execute_sql el 2026-07-16 (sesión
-- login real crm-cm).
-- =============================================================================

create or replace function platform.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from platform.users where id = auth.uid() and role = 'admin'::platform.user_role
  );
$$;

drop policy if exists users_read_admin on platform.users;
drop policy if exists users_update_admin on platform.users;

create policy users_read_admin on platform.users
  for select using (platform.is_admin());

create policy users_update_admin on platform.users
  for update using (platform.is_admin());
