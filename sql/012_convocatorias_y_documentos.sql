-- ============================================================
-- 012 · Convocatorias, carpetas y documentos
--
-- Qué agrega:
--   1. Columnas nuevas en programs: formato, género y archivado.
--   2. Catálogo de modalidades (FOCINE, EFICINE) con sus ediciones por año.
--   3. Plantilla de documentos por modalidad (se llena en el archivo 013).
--   4. Convocatorias por proyecto: las principales (FOCINE/EFICINE) y las
--      aplicaciones chicas (festivales, labs, fondos).
--   5. Documentos por proyecto: código, sub-documentos, lo que pide, responsables,
--      estado, prioridad, fecha límite, liga al editable y liga al final.
--
-- No borra nada. Lo único que cambia en datos existentes: marca como archivados
-- los proyectos creados antes del 1 nov 2026.
-- Requiere haber corrido antes el 011 (usa sus funciones de permiso).
-- Se puede correr más de una vez.
-- Correr en: Supabase → SQL Editor
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. programs
-- ------------------------------------------------------------
alter table public.programs
  add column if not exists formato   text,
  add column if not exists genero    text,
  add column if not exists archivado boolean not null default false;

alter table public.programs drop constraint if exists programs_formato_check;
alter table public.programs add constraint programs_formato_check
  check (formato is null or formato in ('largometraje', 'cortometraje', 'acervo', 'serie'));

alter table public.programs drop constraint if exists programs_genero_check;
alter table public.programs add constraint programs_genero_check
  check (genero is null or genero in ('ficcion', 'documental'));

comment on column public.programs.formato is 'largometraje | cortometraje | acervo | serie (serie: solo desarrollo, sin convocatoria)';
comment on column public.programs.genero  is 'ficcion | documental';

-- Los proyectos anteriores al rediseño pasan al Archivo.
update public.programs set archivado = true
where created_at < '2026-11-01' and archivado = false;

-- ------------------------------------------------------------
-- 2. Catálogo de modalidades y sus ediciones
-- ------------------------------------------------------------
create table if not exists public.convocatoria_modalidades (
  id            uuid primary key default gen_random_uuid(),
  clave         text not null unique,
  programa      text not null check (programa in ('FOCINE', 'EFICINE')),
  nombre        text not null,
  formatos      text[] not null default '{}',   -- a qué formatos aplica; vacío = cualquiera
  generos       text[] not null default '{}',   -- a qué géneros aplica; vacío = cualquiera
  es_principal  boolean not null default false, -- la que la app propone con las preguntas 2 y 3
  condicion     text,                           -- qué la distingue, si no es principal
  orden         integer not null default 0,
  activa        boolean not null default true
);

create table if not exists public.convocatoria_ediciones (
  id               uuid primary key default gen_random_uuid(),
  modalidad_id     uuid not null references public.convocatoria_modalidades(id) on delete cascade,
  anio             integer not null,
  periodo          text not null default '',    -- EFICINE: 'primer periodo', 'segundo periodo'
  apertura         date,
  cierre           date,
  cierre_supuesto  boolean not null default true, -- true mientras la convocatoria no se publique
  fuente           text,
  unique (modalidad_id, anio, periodo)
);

-- ------------------------------------------------------------
-- 3. Plantilla de documentos por modalidad
-- ------------------------------------------------------------
create table if not exists public.plantilla_documentos (
  id                  uuid primary key default gen_random_uuid(),
  modalidad_id        uuid not null references public.convocatoria_modalidades(id) on delete cascade,
  grupo               text not null,            -- 'A', 'B'
  grupo_nombre        text not null,            -- 'Persona responsable', 'Proyecto'
  codigo              text not null,            -- 'A1', 'B12'
  nombre              text not null,
  especificacion      text,                     -- lo que piden las bases
  aplica_si           text check (aplica_si is null or aplica_si in
                        ('persona_fisica', 'persona_moral', 'ficcion', 'documental', 'rodaje_inconcluso')),
  responsable_sugerido text,
  dias_antes_cierre   integer,                  -- para proponer fecha límite contando desde el cierre
  orden               integer not null default 0,
  unique (modalidad_id, codigo, aplica_si)
);

-- ------------------------------------------------------------
-- 4. Convocatorias de un proyecto
-- ------------------------------------------------------------
create table if not exists public.proyecto_convocatorias (
  id               uuid primary key default gen_random_uuid(),
  program_id       uuid not null references public.programs(id) on delete cascade,
  nivel            text not null default 'principal' check (nivel in ('principal', 'aplicacion')),
  modalidad_id     uuid references public.convocatoria_modalidades(id),  -- null en aplicaciones libres
  nombre           text not null,              -- 'FOCINE · Largometrajes documentales', 'Festival de Málaga'
  anio             integer,
  cierre           date,
  cierre_supuesto  boolean not null default false,
  persona_tipo     text check (persona_tipo is null or persona_tipo in ('fisica', 'moral')),
  estado           text not null default 'preparacion'
                   check (estado in ('preparacion', 'registrada', 'aprobada', 'no_aprobada', 'cancelada')),
  notas            text,
  orden            integer not null default 0,
  created_by       uuid references auth.users(id),
  created_at       timestamptz not null default now()
);
create index if not exists idx_proyecto_convocatorias_program on public.proyecto_convocatorias(program_id);

-- Las aplicaciones (festivales, labs, fondos) son solo: título, liga a Drive y fecha límite.
alter table public.proyecto_convocatorias add column if not exists liga text;

-- ------------------------------------------------------------
-- 5. Documentos de un proyecto
-- ------------------------------------------------------------
create table if not exists public.proyecto_documentos (
  id               uuid primary key default gen_random_uuid(),
  program_id       uuid not null references public.programs(id) on delete cascade,
  convocatoria_id  uuid not null references public.proyecto_convocatorias(id) on delete cascade,
  parent_id        uuid references public.proyecto_documentos(id) on delete cascade,  -- sub-documentos (B8.2…)
  origen_id        uuid references public.proyecto_documentos(id) on delete set null, -- mismo documento en otra carpeta
  grupo            text,
  grupo_nombre     text,
  codigo           text,
  nombre           text not null,
  especificacion   text,
  responsables     text,                       -- texto libre: 'Jimena / Pau', 'Producción (Marimar)'
  responsable_id   uuid references public.participants(id) on delete set null,
  estado           text not null default 'pendiente'
                   check (estado in ('pendiente', 'proceso', 'revision', 'listo', 'no_aplica')),
  prioridad        text check (prioridad is null or prioridad in ('baja', 'media', 'maxima')),
  fecha_limite     date,
  liga_editable    text,
  liga_final       text,
  notas            text,
  de_plantilla     boolean not null default false,
  orden            integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  updated_by       uuid references auth.users(id)
);
create index if not exists idx_proyecto_documentos_program on public.proyecto_documentos(program_id);
create index if not exists idx_proyecto_documentos_conv    on public.proyecto_documentos(convocatoria_id);
create index if not exists idx_proyecto_documentos_parent  on public.proyecto_documentos(parent_id);

-- ------------------------------------------------------------
-- 6. Seguridad de las tablas nuevas
-- ------------------------------------------------------------
alter table public.convocatoria_modalidades enable row level security;
alter table public.convocatoria_ediciones   enable row level security;
alter table public.plantilla_documentos     enable row level security;
alter table public.proyecto_convocatorias   enable row level security;
alter table public.proyecto_documentos      enable row level security;

-- Permisos de tabla: solo para quien tenga sesión (nada para visitantes anónimos).
grant select, insert, update, delete on
  public.convocatoria_modalidades, public.convocatoria_ediciones, public.plantilla_documentos,
  public.proyecto_convocatorias, public.proyecto_documentos
  to authenticated;
revoke all on
  public.convocatoria_modalidades, public.convocatoria_ediciones, public.plantilla_documentos,
  public.proyecto_convocatorias, public.proyecto_documentos
  from anon;

-- Catálogo: lo lee quien tenga sesión; lo cambia la administradora.
drop policy if exists "sf_modalidades_select" on public.convocatoria_modalidades;
drop policy if exists "sf_modalidades_write"  on public.convocatoria_modalidades;
create policy "sf_modalidades_select" on public.convocatoria_modalidades for select to authenticated using (true);
create policy "sf_modalidades_write"  on public.convocatoria_modalidades for all to authenticated
  using (sf_is_any_admin()) with check (sf_is_any_admin());

drop policy if exists "sf_ediciones_select" on public.convocatoria_ediciones;
drop policy if exists "sf_ediciones_write"  on public.convocatoria_ediciones;
create policy "sf_ediciones_select" on public.convocatoria_ediciones for select to authenticated using (true);
create policy "sf_ediciones_write"  on public.convocatoria_ediciones for all to authenticated
  using (sf_is_any_admin()) with check (sf_is_any_admin());

drop policy if exists "sf_plantilla_select" on public.plantilla_documentos;
drop policy if exists "sf_plantilla_write"  on public.plantilla_documentos;
create policy "sf_plantilla_select" on public.plantilla_documentos for select to authenticated using (true);
create policy "sf_plantilla_write"  on public.plantilla_documentos for all to authenticated
  using (sf_is_any_admin()) with check (sf_is_any_admin());

-- Convocatorias del proyecto: las ve su equipo; las administra producción.
drop policy if exists "sf_pconv_select" on public.proyecto_convocatorias;
drop policy if exists "sf_pconv_insert" on public.proyecto_convocatorias;
drop policy if exists "sf_pconv_update" on public.proyecto_convocatorias;
drop policy if exists "sf_pconv_delete" on public.proyecto_convocatorias;
create policy "sf_pconv_select" on public.proyecto_convocatorias for select to authenticated
  using (sf_can_see_program(program_id));
create policy "sf_pconv_insert" on public.proyecto_convocatorias for insert to authenticated
  with check (sf_can_edit_program(program_id));
create policy "sf_pconv_update" on public.proyecto_convocatorias for update to authenticated
  using (sf_can_edit_program(program_id)) with check (sf_can_edit_program(program_id));
create policy "sf_pconv_delete" on public.proyecto_convocatorias for delete to authenticated
  using (sf_can_edit_program(program_id));

-- Documentos: los ve el equipo; producción crea y borra; el equipo creativo
-- (colaboradores) puede actualizar estado, ligas y notas.
drop policy if exists "sf_pdoc_select" on public.proyecto_documentos;
drop policy if exists "sf_pdoc_insert" on public.proyecto_documentos;
drop policy if exists "sf_pdoc_update" on public.proyecto_documentos;
drop policy if exists "sf_pdoc_delete" on public.proyecto_documentos;
create policy "sf_pdoc_select" on public.proyecto_documentos for select to authenticated
  using (sf_can_see_program(program_id));
create policy "sf_pdoc_insert" on public.proyecto_documentos for insert to authenticated
  with check (sf_can_edit_program(program_id));
create policy "sf_pdoc_update" on public.proyecto_documentos for update to authenticated
  using (sf_can_contribute_program(program_id)) with check (sf_can_contribute_program(program_id));
create policy "sf_pdoc_delete" on public.proyecto_documentos for delete to authenticated
  using (sf_can_edit_program(program_id));

-- ------------------------------------------------------------
-- 7. Modalidades (nombres según las convocatorias 2026 de IMCINE)
-- ------------------------------------------------------------
insert into public.convocatoria_modalidades (clave, programa, nombre, formatos, generos, es_principal, condicion, orden) values
  ('focine_largo_ficcion',     'FOCINE',  'Producción de largometrajes de ficción',     '{largometraje}',              '{ficcion}',            true,  null, 1),
  ('focine_largo_documental',  'FOCINE',  'Producción de largometrajes documentales',   '{largometraje}',              '{documental}',         true,  null, 2),
  ('focine_cortometrajes',     'FOCINE',  'Producción de cortometrajes',                '{cortometraje}',              '{ficcion,documental}', true,  null, 3),
  ('focine_acervos',           'FOCINE',  'Rescate y preservación de la memoria cinematográfica (Acervos)', '{acervo}', '{}',                  true,  null, 4),
  ('focine_postproduccion',    'FOCINE',  'Postproducción',                             '{largometraje,cortometraje}', '{ficcion,documental}', false, 'Ya hay un corte que mostrar', 5),
  ('focine_estados',           'FOCINE',  'Producción de largometrajes en los estados', '{largometraje}',              '{ficcion,documental}', false, '70% del equipo y de las locaciones en el estado', 6),
  ('focine_operas_primas',     'FOCINE',  'Producción de óperas primas de escuelas de cine', '{largometraje}',         '{ficcion,documental}', false, 'Escuela con RVOE o egreso de no más de cinco años', 7),
  ('focine_infancias',         'FOCINE',  'Producción de cine para las infancias',      '{largometraje,cortometraje}', '{ficcion,documental}', false, 'Público menor de 18 años', 8),
  ('focine_animacion',         'FOCINE',  'Preproducción y producción de cine de animación', '{largometraje,cortometraje}', '{}',              false, 'Técnica de animación', 9),
  ('focine_experimental',      'FOCINE',  'Apoyo al cine experimental',                 '{}',                          '{}',                   false, 'Propuesta experimental', 10),
  ('eficine_produccion',       'EFICINE', 'EFICINE Producción',                         '{largometraje}',              '{ficcion,documental}', true,  null, 11),
  ('eficine_postproduccion',   'EFICINE', 'EFICINE Postproducción',                     '{largometraje}',              '{ficcion,documental}', false, 'Rodaje concluido y sin EFICINE Producción previo', 12)
on conflict (clave) do update set
  programa = excluded.programa, nombre = excluded.nombre, formatos = excluded.formatos,
  generos = excluded.generos, es_principal = excluded.es_principal,
  condicion = excluded.condicion, orden = excluded.orden;

-- Ediciones 2027: la convocatoria aún no se publica. Se deja el cierre supuesto
-- de FOCINE (29 ene 2027; en 2026 fue el 30 de enero). EFICINE queda sin fecha.
insert into public.convocatoria_ediciones (modalidad_id, anio, periodo, cierre, cierre_supuesto, fuente)
select m.id, 2027, '', date '2027-01-29', true, 'Supuesto a partir del cierre 2026 (30 ene 2026)'
from public.convocatoria_modalidades m
where m.programa = 'FOCINE'
on conflict (modalidad_id, anio, periodo) do nothing;

insert into public.convocatoria_ediciones (modalidad_id, anio, periodo, cierre, cierre_supuesto, fuente)
select m.id, 2027, p.periodo, null, true, 'Sin publicar. En 2026: 30 ene–13 feb y 1–15 jul'
from public.convocatoria_modalidades m
cross join (values ('primer periodo'), ('segundo periodo')) as p(periodo)
where m.programa = 'EFICINE'
on conflict (modalidad_id, anio, periodo) do nothing;

commit;
