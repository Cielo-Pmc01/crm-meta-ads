-- =============================================================================
-- Migración 007 — Auto-promover a Luciana a rol 'cm' al registrarse en crm-cm
-- =============================================================================
-- Mismo mecanismo que la 003 (auto-admin para Cielo), extendido para el email
-- de Luciana. Cualquier otro email sigue cayendo en 'viewer' por default.
--
-- Aplicada directo vía Supabase MCP execute_sql el 2026-07-16 (sesión login
-- real crm-cm).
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
    when new.email = 'patagoniamediacentercm@gmail.com' then 'cm'::platform.user_role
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
