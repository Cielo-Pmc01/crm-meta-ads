-- =============================================================================
-- Migración 003 — Auto-promover a Cielo a 'admin' al registrarse
-- =============================================================================
-- Antes: todo signup nuevo caía en 'viewer' y había que promoverlo a mano con un
-- UPDATE manual. Cielo pidió que su propia cuenta quede funcional sin ese paso.
--
-- Cualquier otro email sigue cayendo en 'viewer' por default (curación de
-- sp_visible_metrics intacta) — este cambio solo afecta el email de Cielo.
--
-- Aplicada directo vía Supabase MCP execute_sql el 2026-07-08 (sesión 3).
-- =============================================================================

create or replace function platform.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  assigned_role platform.user_role;
begin
  assigned_role := case
    when new.email = 'patagoniamediacenter01@gmail.com' then 'admin'::platform.user_role
    else 'viewer'::platform.user_role
  end;

  insert into platform.users (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    assigned_role
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
