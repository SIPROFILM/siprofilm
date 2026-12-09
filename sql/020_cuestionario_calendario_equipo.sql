-- ============================================================
-- 020 · Cuestionario, calendario para Google y equipo visible
--
-- Qué agrega:
--   1. programs.cal_token: clave de la liga de calendario de cada proyecto
--      (la liga se pega en Google Calendar, Apple u Outlook).
--   2. proyecto_respuestas: respuestas del cuestionario "Punto de partida",
--      una fila por pregunta. Las ve el equipo; las escribe quien produce
--      o colabora.
--   3. El equipo del proyecto ya es visible para todo el equipo (antes solo
--      para producción), con nombre y correo de sus integrantes y de la
--      administradora. Nadie ve correos de gente con la que no comparte proyecto.
--   4. Green Gold: respuestas que ya venían en el dossier, para confirmar o corregir.
--
-- No borra nada. Requiere el 011 y el 012.
-- Se puede correr más de una vez.
-- Correr en: Supabase → SQL Editor
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. Liga de calendario
-- ------------------------------------------------------------
alter table public.programs
  add column if not exists cal_token uuid not null default gen_random_uuid();

comment on column public.programs.cal_token is
  'Clave de la liga de calendario (.ics) del proyecto. Si se cambia, las suscripciones anteriores dejan de funcionar.';

-- ------------------------------------------------------------
-- 2. Cuestionario "Punto de partida"
-- ------------------------------------------------------------
create table if not exists public.proyecto_respuestas (
  program_id  uuid not null references public.programs(id) on delete cascade,
  clave       text not null,
  respuesta   text not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users(id),
  primary key (program_id, clave)
);

alter table public.proyecto_respuestas enable row level security;
grant select, insert, update, delete on public.proyecto_respuestas to authenticated;
revoke all on public.proyecto_respuestas from anon;

drop policy if exists "sf_presp_select" on public.proyecto_respuestas;
drop policy if exists "sf_presp_insert" on public.proyecto_respuestas;
drop policy if exists "sf_presp_update" on public.proyecto_respuestas;
drop policy if exists "sf_presp_delete" on public.proyecto_respuestas;
create policy "sf_presp_select" on public.proyecto_respuestas for select to authenticated
  using (sf_can_see_program(program_id));
create policy "sf_presp_insert" on public.proyecto_respuestas for insert to authenticated
  with check (sf_can_contribute_program(program_id));
create policy "sf_presp_update" on public.proyecto_respuestas for update to authenticated
  using (sf_can_contribute_program(program_id)) with check (sf_can_contribute_program(program_id));
create policy "sf_presp_delete" on public.proyecto_respuestas for delete to authenticated
  using (sf_can_contribute_program(program_id));

-- ------------------------------------------------------------
-- 3. Equipo visible para el equipo
-- ------------------------------------------------------------
-- Quién está en el proyecto: lo ve cualquiera que pueda ver el proyecto.
drop policy if exists "sf_program_members_select" on public.program_members;
create policy "sf_program_members_select" on public.program_members for select to authenticated
  using (user_id = auth.uid() or sf_can_see_program(program_id));

-- Nombre y correo de alguien: el propio, los de quien comparte un proyecto
-- conmigo y los de la administradora de mis empresas. La administradora ve todos.
create or replace function public.sf_can_see_profile(p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select p_user = auth.uid()
      or sf_is_any_admin()
      or exists (select 1 from program_members a
                 join program_members b on b.program_id = a.program_id
                 where a.user_id = auth.uid() and b.user_id = p_user)
      or exists (select 1 from user_organizations mine
                 join user_organizations theirs on theirs.org_id = mine.org_id
                 where mine.user_id = auth.uid() and theirs.user_id = p_user and theirs.role = 'admin');
$$;
revoke all on function public.sf_can_see_profile(uuid) from public, anon;
grant execute on function public.sf_can_see_profile(uuid) to authenticated;

drop policy if exists "sf_user_profiles_select" on public.user_profiles;
create policy "sf_user_profiles_select" on public.user_profiles for select to authenticated
  using (sf_can_see_profile(user_id));

-- Nombre visible de la administradora
insert into public.user_profiles (user_id, email, full_name)
select u.id, u.email, 'Paulina Aguado'
  from auth.users u
 where lower(u.email) = 'ceo@caproconsultores.com'
on conflict (user_id) do update
  set full_name = coalesce(public.user_profiles.full_name, excluded.full_name);

-- ------------------------------------------------------------
-- 4. Green Gold: lo que ya decía el dossier (se puede corregir en la app)
-- ------------------------------------------------------------
insert into public.proyecto_respuestas (program_id, clave, respuesta)
select p.id, v.clave, v.respuesta
  from public.programs p,
  (values
    ('titulo',      'Green Gold'),
    ('genero',      'Documental'),
    ('duracion',    '90'),
    ('logline',     'In Mexico, the world’s avocado capital, forests fall and fortunes rise as land defenders and producers confront cartel violence, deforestation, and growing water scarcity. As global demand reshapes two towns, they clash over what’s worth protecting: profit, people, or the land itself.'),
    ('dir',         'Sélim Benzeghia, Ivonne Serna'),
    ('codir',       'Sí'),
    ('autores',     'Sélim Benzeghia, Ivonne Serna'),
    ('material',    'Tráiler y sample en Vimeo'),
    ('apoyos',      'IDFA Forum 2025, CPH:DOX Forum 2026, FIFDH Impact Forum 2026'),
    ('productoras', 'Koudéta Films, Documist'),
    ('foto',        'Sélim Benzeghia'),
    ('personajes',  'Memo, María, Julio, Paulo, Gabriel'),
    ('locaciones',  'Madero y Tancítaro, Michoacán, México'),
    ('existe',      'Carpeta o dossier')
  ) as v(clave, respuesta)
 where lower(p.name) = 'green gold'
on conflict (program_id, clave) do nothing;

commit;

-- Comprobación
select
  (select count(*) from public.programs where cal_token is not null)                as proyectos_con_liga_de_calendario,
  (select count(*) from public.proyecto_respuestas)                                 as respuestas_guardadas,
  (select full_name from public.user_profiles p join auth.users u on u.id = p.user_id
    where lower(u.email) = 'ceo@caproconsultores.com')                              as administradora;
