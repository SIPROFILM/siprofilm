-- ============================================================
-- 011 · Seguridad: activar la protección por fila (RLS) en todas las tablas
--
-- Situación encontrada el 1 dic 2026: solo activity_catalog y participants
-- tenían RLS activa. En las demás tablas las políticas existían pero no se
-- aplicaban, así que cualquiera con la llave pública podía leer y escribir.
--
-- Qué hace este archivo:
--   1. Crea funciones de apoyo para preguntar "¿esta persona puede ver/editar X?".
--   2. Reemplaza las políticas por unas basadas en empresa y en equipo del proyecto.
--   3. Activa RLS en todas las tablas.
--
-- No borra ni modifica datos. Se puede correr más de una vez.
-- Para deshacerlo: 011_seguridad_deshacer.sql
-- Correr en: Supabase → SQL Editor
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. Funciones de apoyo
--    SECURITY DEFINER para que puedan consultar las tablas de membresía
--    sin que las políticas se llamen a sí mismas en círculo.
-- ------------------------------------------------------------

create or replace function public.sf_is_org_member(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_organizations
                 where user_id = auth.uid() and org_id = p_org);
$$;

create or replace function public.sf_is_org_editor(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_organizations
                 where user_id = auth.uid() and org_id = p_org
                   and role in ('admin', 'member'));
$$;

create or replace function public.sf_is_org_admin(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_organizations
                 where user_id = auth.uid() and org_id = p_org and role = 'admin');
$$;

-- Administradora de al menos una empresa (hoy: Paulina)
create or replace function public.sf_is_any_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_organizations
                 where user_id = auth.uid() and role = 'admin');
$$;

-- Rol de la persona en el equipo de un proyecto (null si no está)
create or replace function public.sf_program_role(p_program uuid)
returns text language sql stable security definer set search_path = public as $$
  select role from program_members
  where program_id = p_program and user_id = auth.uid()
  limit 1;
$$;

-- Ver un proyecto: ser de su empresa, estar en su equipo,
-- o (proyecto sin empresa) ser administradora o quien lo creó.
create or replace function public.sf_can_see_program(p_program uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from programs p
    where p.id = p_program
      and (
        (p.org_id is not null and sf_is_org_member(p.org_id))
        or (p.org_id is null and (sf_is_any_admin() or p.created_by = auth.uid()))
        or sf_program_role(p.id) is not null
      )
  );
$$;

-- Administrar un proyecto: empresa (admin o miembro) o rol admin/producer en el equipo.
create or replace function public.sf_can_edit_program(p_program uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from programs p
    where p.id = p_program
      and (
        (p.org_id is not null and sf_is_org_editor(p.org_id))
        or (p.org_id is null and (sf_is_any_admin() or p.created_by = auth.uid()))
        or sf_program_role(p.id) in ('admin', 'producer')
      )
  );
$$;

-- Contribuir (cambiar estado de entregas): lo anterior, o ser colaborador del equipo.
create or replace function public.sf_can_contribute_program(p_program uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select sf_can_edit_program(p_program) or sf_program_role(p_program) = 'collaborator';
$$;

-- Empresas cuyos datos básicos puede ver: las suyas y las de proyectos donde está en el equipo.
create or replace function public.sf_can_see_org(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select sf_is_org_member(p_org)
      or exists (select 1 from programs p
                 join program_members m on m.program_id = p.id
                 where p.org_id = p_org and m.user_id = auth.uid());
$$;

revoke all on function public.sf_is_org_member(uuid), public.sf_is_org_editor(uuid),
  public.sf_is_org_admin(uuid), public.sf_is_any_admin(), public.sf_program_role(uuid),
  public.sf_can_see_program(uuid), public.sf_can_edit_program(uuid),
  public.sf_can_contribute_program(uuid), public.sf_can_see_org(uuid) from public, anon;
grant execute on function public.sf_is_org_member(uuid), public.sf_is_org_editor(uuid),
  public.sf_is_org_admin(uuid), public.sf_is_any_admin(), public.sf_program_role(uuid),
  public.sf_can_see_program(uuid), public.sf_can_edit_program(uuid),
  public.sf_can_contribute_program(uuid), public.sf_can_see_org(uuid) to authenticated;

-- Buscar a alguien por correo (para invitar al equipo): solo con sesión iniciada.
revoke all on function public.get_user_id_by_email(text) from public, anon;
grant execute on function public.get_user_id_by_email(text) to authenticated;

-- ------------------------------------------------------------
-- 2. Políticas
-- ------------------------------------------------------------

-- programs
drop policy if exists "auth_full_access" on public.programs;
drop policy if exists "users_see_org_programs" on public.programs;
drop policy if exists "users_insert_org_programs" on public.programs;
drop policy if exists "users_update_org_programs" on public.programs;
drop policy if exists "admins_delete_org_programs" on public.programs;
drop policy if exists "sf_programs_select" on public.programs;
drop policy if exists "sf_programs_insert" on public.programs;
drop policy if exists "sf_programs_update" on public.programs;
drop policy if exists "sf_programs_delete" on public.programs;

create policy "sf_programs_select" on public.programs for select to authenticated
  using (sf_can_see_program(id));
create policy "sf_programs_insert" on public.programs for insert to authenticated
  with check ((org_id is not null and sf_is_org_editor(org_id))
              or (org_id is null and sf_is_any_admin()));
create policy "sf_programs_update" on public.programs for update to authenticated
  using (sf_can_edit_program(id))
  with check ((org_id is not null and (sf_is_org_editor(org_id) or sf_program_role(id) in ('admin','producer')))
              or (org_id is null and (sf_is_any_admin() or created_by = auth.uid())));
create policy "sf_programs_delete" on public.programs for delete to authenticated
  using ((org_id is not null and sf_is_org_admin(org_id))
         or (org_id is null and sf_is_any_admin()));

-- activities
drop policy if exists "auth_full_access" on public.activities;
drop policy if exists "sf_activities_select" on public.activities;
drop policy if exists "sf_activities_insert" on public.activities;
drop policy if exists "sf_activities_update" on public.activities;
drop policy if exists "sf_activities_delete" on public.activities;

create policy "sf_activities_select" on public.activities for select to authenticated
  using (sf_can_see_program(program_id));
create policy "sf_activities_insert" on public.activities for insert to authenticated
  with check (sf_can_edit_program(program_id));
create policy "sf_activities_update" on public.activities for update to authenticated
  using (sf_can_contribute_program(program_id))
  with check (sf_can_contribute_program(program_id));
create policy "sf_activities_delete" on public.activities for delete to authenticated
  using (sf_can_edit_program(program_id));

-- activity_log
drop policy if exists "auth_full_access" on public.activity_log;
drop policy if exists "sf_activity_log_select" on public.activity_log;
drop policy if exists "sf_activity_log_insert" on public.activity_log;

create policy "sf_activity_log_select" on public.activity_log for select to authenticated
  using (exists (select 1 from activities a
                 where a.id = activity_id and sf_can_see_program(a.program_id)));
create policy "sf_activity_log_insert" on public.activity_log for insert to authenticated
  with check (exists (select 1 from activities a
                      where a.id = activity_id and sf_can_contribute_program(a.program_id)));

-- program_members
drop policy if exists "sf_program_members_select" on public.program_members;
drop policy if exists "sf_program_members_insert" on public.program_members;
drop policy if exists "sf_program_members_update" on public.program_members;
drop policy if exists "sf_program_members_delete" on public.program_members;

create policy "sf_program_members_select" on public.program_members for select to authenticated
  using (user_id = auth.uid() or sf_can_edit_program(program_id));
create policy "sf_program_members_insert" on public.program_members for insert to authenticated
  with check (sf_can_edit_program(program_id));
create policy "sf_program_members_update" on public.program_members for update to authenticated
  using (sf_can_edit_program(program_id)) with check (sf_can_edit_program(program_id));
create policy "sf_program_members_delete" on public.program_members for delete to authenticated
  using (sf_can_edit_program(program_id));

-- organizations
drop policy if exists "users_see_own_orgs" on public.organizations;
drop policy if exists "admins_update_own_org" on public.organizations;
drop policy if exists "sf_organizations_select" on public.organizations;
drop policy if exists "sf_organizations_update" on public.organizations;

create policy "sf_organizations_select" on public.organizations for select to authenticated
  using (sf_can_see_org(id));
create policy "sf_organizations_update" on public.organizations for update to authenticated
  using (sf_is_org_admin(id)) with check (sf_is_org_admin(id));

-- user_organizations
drop policy if exists "users_see_own_memberships" on public.user_organizations;
drop policy if exists "admins_manage_memberships" on public.user_organizations;
drop policy if exists "sf_user_orgs_select" on public.user_organizations;
drop policy if exists "sf_user_orgs_insert" on public.user_organizations;
drop policy if exists "sf_user_orgs_update" on public.user_organizations;
drop policy if exists "sf_user_orgs_delete" on public.user_organizations;

create policy "sf_user_orgs_select" on public.user_organizations for select to authenticated
  using (user_id = auth.uid() or sf_is_org_admin(org_id));
create policy "sf_user_orgs_insert" on public.user_organizations for insert to authenticated
  with check (sf_is_org_admin(org_id));
create policy "sf_user_orgs_update" on public.user_organizations for update to authenticated
  using (sf_is_org_admin(org_id)) with check (sf_is_org_admin(org_id));
create policy "sf_user_orgs_delete" on public.user_organizations for delete to authenticated
  using (sf_is_org_admin(org_id));

-- user_profiles (correos): cada quien el suyo; la administradora, todos.
drop policy if exists "sf_user_profiles_select" on public.user_profiles;
create policy "sf_user_profiles_select" on public.user_profiles for select to authenticated
  using (user_id = auth.uid() or sf_is_any_admin());

-- participants
drop policy if exists "auth_full_access" on public.participants;
drop policy if exists "sf_participants_select" on public.participants;
drop policy if exists "sf_participants_insert" on public.participants;
drop policy if exists "sf_participants_update" on public.participants;
drop policy if exists "sf_participants_delete" on public.participants;

create policy "sf_participants_select" on public.participants for select to authenticated
  using ((org_id is not null and sf_can_see_org(org_id))
         or (org_id is null and sf_is_any_admin()));
create policy "sf_participants_insert" on public.participants for insert to authenticated
  with check ((org_id is not null and sf_is_org_editor(org_id))
              or (org_id is null and sf_is_any_admin()));
create policy "sf_participants_update" on public.participants for update to authenticated
  using ((org_id is not null and sf_is_org_editor(org_id)) or (org_id is null and sf_is_any_admin()))
  with check ((org_id is not null and sf_is_org_editor(org_id)) or (org_id is null and sf_is_any_admin()));
create policy "sf_participants_delete" on public.participants for delete to authenticated
  using ((org_id is not null and sf_is_org_admin(org_id)) or (org_id is null and sf_is_any_admin()));

-- activity_catalog
drop policy if exists "auth_full_access" on public.activity_catalog;
drop policy if exists "sf_activity_catalog_select" on public.activity_catalog;
drop policy if exists "sf_activity_catalog_write" on public.activity_catalog;

create policy "sf_activity_catalog_select" on public.activity_catalog for select to authenticated
  using (true);
create policy "sf_activity_catalog_write" on public.activity_catalog for all to authenticated
  using ((org_id is not null and sf_is_org_editor(org_id)) or (org_id is null and sf_is_any_admin()))
  with check ((org_id is not null and sf_is_org_editor(org_id)) or (org_id is null and sf_is_any_admin()));

-- org_stages y org_project_types: se leen con sesión; las cambia la admin de esa empresa.
drop policy if exists "sf_org_stages_select" on public.org_stages;
drop policy if exists "sf_org_stages_write" on public.org_stages;
create policy "sf_org_stages_select" on public.org_stages for select to authenticated
  using (sf_can_see_org(org_id));
create policy "sf_org_stages_write" on public.org_stages for all to authenticated
  using (sf_is_org_admin(org_id)) with check (sf_is_org_admin(org_id));

drop policy if exists "sf_org_project_types_select" on public.org_project_types;
drop policy if exists "sf_org_project_types_write" on public.org_project_types;
create policy "sf_org_project_types_select" on public.org_project_types for select to authenticated
  using (sf_can_see_org(org_id));
create policy "sf_org_project_types_write" on public.org_project_types for all to authenticated
  using (sf_is_org_admin(org_id)) with check (sf_is_org_admin(org_id));

-- cost_categories: catálogo de solo lectura para quien tenga sesión; lo cambia la admin.
drop policy if exists "sf_cost_categories_select" on public.cost_categories;
drop policy if exists "sf_cost_categories_write" on public.cost_categories;
create policy "sf_cost_categories_select" on public.cost_categories for select to authenticated
  using (true);
create policy "sf_cost_categories_write" on public.cost_categories for all to authenticated
  using (sf_is_any_admin()) with check (sf_is_any_admin());

-- settings: la dirección del webhook de Slack solo la ve la admin; lo demás, quien tenga sesión.
drop policy if exists "sf_settings_select" on public.settings;
drop policy if exists "sf_settings_write" on public.settings;
create policy "sf_settings_select" on public.settings for select to authenticated
  using (key <> 'slack_webhook_url' or sf_is_any_admin());
create policy "sf_settings_write" on public.settings for all to authenticated
  using (sf_is_any_admin()) with check (sf_is_any_admin());

-- ------------------------------------------------------------
-- 3. Activar RLS en todas las tablas
-- ------------------------------------------------------------
alter table public.programs            enable row level security;
alter table public.activities          enable row level security;
alter table public.activity_log        enable row level security;
alter table public.program_members     enable row level security;
alter table public.organizations       enable row level security;
alter table public.user_organizations  enable row level security;
alter table public.user_profiles       enable row level security;
alter table public.participants        enable row level security;
alter table public.activity_catalog    enable row level security;
alter table public.org_stages          enable row level security;
alter table public.org_project_types   enable row level security;
alter table public.cost_categories     enable row level security;
alter table public.settings            enable row level security;

commit;
