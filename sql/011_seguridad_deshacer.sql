-- ============================================================
-- Deshace 011_seguridad.sql de forma inmediata: deja las tablas
-- como estaban el 1 dic 2026 (RLS activa solo en activity_catalog y participants).
-- Úsalo solo si algo dejó de funcionar después de correr el 011.
-- No borra datos. Las políticas y funciones nuevas se quedan, sin efecto.
-- ============================================================
begin;

alter table public.programs            disable row level security;
alter table public.activities          disable row level security;
alter table public.activity_log        disable row level security;
alter table public.program_members     disable row level security;
alter table public.organizations       disable row level security;
alter table public.user_organizations  disable row level security;
alter table public.user_profiles       disable row level security;
alter table public.org_stages          disable row level security;
alter table public.org_project_types   disable row level security;
alter table public.cost_categories     disable row level security;
alter table public.settings            disable row level security;

-- Estas dos ya tenían RLS con acceso total para quien tuviera sesión.
drop policy if exists "auth_full_access" on public.participants;
create policy "auth_full_access" on public.participants
  for all using (auth.role() = 'authenticated');
drop policy if exists "auth_full_access" on public.activity_catalog;
create policy "auth_full_access" on public.activity_catalog
  for all using (auth.role() = 'authenticated');

commit;
