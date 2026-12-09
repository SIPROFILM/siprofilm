-- ============================================================
-- 019 · Alta de los proyectos a convocatoria 2027, sus carpetas y sus equipos
--
-- Fuente: "Reporte SIPROFILM - proyectos a convocatoria 2027" (8 dic 2026).
--
-- Qué hace:
--   1. María, Andrea y Jimena dejan de ser "administradoras" de su empresa
--      y quedan como miembros. En SIPROFILM, ser administradora de cualquier
--      empresa permite ver los correos de todas las cuentas y cambiar el
--      catálogo de convocatorias; eso debe quedar solo en Paulina.
--      Siguen pudiendo editar su proyecto.
--   2. Las empresas nuevas reciben las mismas etapas que Scopio.
--   3. Crea los proyectos que faltan (Green Gold ya existe):
--        FUERA DE JUEGO              · María Mondragón  · FOCINE ficción
--        ANTES DE APRENDER A FLOTAR  · Andrea           · FOCINE ficción
--        TORREONCITOS                · Jimena Mancilla  · FOCINE Postproducción + EFICINE Postproducción
--        ARCHIVO PAOLO GORI          · Casa Gori        · FOCINE Acervos
--      Si ya existe un proyecto con ese título, no crea otro: usa el que hay.
--   4. Crea la carpeta de cada convocatoria a partir de su plantilla
--      (misma lógica que el botón "Crear carpeta" de la app).
--   5. Agrega a cada persona al equipo de su proyecto.
--   6. Escribe los candados y pendientes del reporte en "Qué falta" de la
--      ficha, solo si ese campo está vacío.
--
-- Requiere haber corrido antes el 018 (plantillas).
-- Se puede correr más de una vez: no duplica proyectos, carpetas ni equipo.
-- Correr en: Supabase → SQL Editor
-- ============================================================

begin;

do $$
declare
  v_admin  uuid;
  v_scopio uuid;
  r record;
  c record;
  v_prog uuid;
  v_org  uuid;
  v_mod  record;
  v_conv uuid;
  v_user uuid;
  v_nombre text;
  v_fisica_largo boolean;
begin
  select id into v_admin from auth.users where lower(email) = 'ceo@caproconsultores.com';
  if v_admin is null then
    raise exception 'No se encontró la cuenta ceo@caproconsultores.com';
  end if;

  if not exists (select 1 from public.plantilla_documentos p
                 join public.convocatoria_modalidades m on m.id = p.modalidad_id
                 where m.clave = 'focine_postproduccion') then
    raise exception 'Falta correr antes el archivo 018 (plantillas de postproducción, acervos y EFICINE).';
  end if;

  -- ----------------------------------------------------------
  -- 1. Una sola administradora
  -- ----------------------------------------------------------
  update public.user_organizations uo
     set role = 'member'
    from auth.users u
   where u.id = uo.user_id
     and uo.role = 'admin'
     and lower(u.email) in ('mariamondragongtagle@gmail.com', 'andreaapc3@gmail.com', 'jimena@catatonia.tv');

  -- ----------------------------------------------------------
  -- 2. Etapas para las empresas que no tienen
  -- ----------------------------------------------------------
  select id into v_scopio from public.organizations where slug = 'scopio';
  if v_scopio is not null then
    insert into public.org_stages (org_id, key, label, icon, color, color_light, sort_order)
    select o.id, s.key, s.label, s.icon, s.color, s.color_light, s.sort_order
      from public.organizations o
      join public.org_stages s on s.org_id = v_scopio
     where o.slug in ('maria-mondragon', 'andrea-angeles', 'jimena-mancilla', 'catatonia', 'capro-films', 'casagori')
       and not exists (select 1 from public.org_stages x where x.org_id = o.id);
  end if;

  -- ----------------------------------------------------------
  -- 3 y 4. Proyectos y carpetas
  -- ----------------------------------------------------------
  create temp table _alta (
    titulo text, org_slug text, formato text, genero text, content_type text, director text, stage text
  ) on commit drop;
  insert into _alta values
    ('FUERA DE JUEGO',             'maria-mondragon', 'largometraje', 'ficcion', 'Ficción', 'María Mondragón',       'desarrollo'),
    ('ANTES DE APRENDER A FLOTAR', 'andrea-angeles',  'largometraje', 'ficcion', 'Ficción', 'Andrea de los Ángeles', 'desarrollo'),
    ('TORREONCITOS',               'jimena-mancilla', 'largometraje', 'ficcion', 'Ficción', null,                    'postproduccion'),
    ('ARCHIVO PAOLO GORI',         'casagori',        'acervo',       null,      null,      null,                    'desarrollo');

  create temp table _carp (
    titulo text, clave text, periodo text, cierre date, cierre_supuesto boolean, persona text, inconcluso boolean
  ) on commit drop;
  insert into _carp values
    ('FUERA DE JUEGO',             'focine_largo_ficcion',   '',               date '2027-01-29', true, 'fisica', false),
    ('ANTES DE APRENDER A FLOTAR', 'focine_largo_ficcion',   '',               date '2027-01-29', true, 'fisica', false),
    ('TORREONCITOS',               'focine_postproduccion',  '',               date '2027-01-29', true, 'fisica', false),
    ('TORREONCITOS',               'eficine_postproduccion', 'primer periodo', null,              true, null,     false),
    ('ARCHIVO PAOLO GORI',         'focine_acervos',         '',               date '2027-01-29', true, 'moral',  false);

  for r in select * from _alta loop
    select id into v_org from public.organizations where slug = r.org_slug;
    if v_org is null then
      raise exception 'No existe la empresa con slug %', r.org_slug;
    end if;

    select id into v_prog from public.programs where lower(name) = lower(r.titulo);
    if v_prog is null then
      insert into public.programs
        (name, start_date, org_id, stage, formato, genero, content_type, director, target_end_date, created_by, archivado)
      values
        (r.titulo, current_date, v_org, r.stage, r.formato, r.genero, r.content_type, r.director,
         (select min(cierre) from _carp where titulo = r.titulo), v_admin, false)
      returning id into v_prog;
      raise notice 'Proyecto creado: %', r.titulo;
    else
      update public.programs
         set archivado = false,
             formato = coalesce(formato, r.formato),
             genero  = coalesce(genero, r.genero)
       where id = v_prog;
      raise notice 'Ya existía un proyecto llamado %: se usa ese (no se movió de empresa).', r.titulo;
    end if;

    for c in select * from _carp where titulo = r.titulo loop
      select * into v_mod from public.convocatoria_modalidades where clave = c.clave;
      if v_mod.id is null then
        raise exception 'No existe la modalidad %', c.clave;
      end if;

      if exists (select 1 from public.proyecto_convocatorias
                  where program_id = v_prog and nivel = 'principal' and modalidad_id = v_mod.id) then
        raise notice '  % ya tenía la carpeta %: no se duplica.', r.titulo, c.clave;
        continue;
      end if;

      v_nombre := case when v_mod.programa = 'FOCINE' then 'FOCINE · ' || v_mod.nombre else v_mod.nombre end
                  || case when c.periodo <> '' then ' · ' || c.periodo else '' end;

      insert into public.proyecto_convocatorias
        (program_id, nivel, modalidad_id, nombre, anio, cierre, cierre_supuesto, persona_tipo, created_by)
      values
        (v_prog, 'principal', v_mod.id, v_nombre, 2027, c.cierre, c.cierre_supuesto, c.persona, v_admin)
      returning id into v_conv;

      -- En largometrajes, la sección A de persona física se renumera como en el
      -- reporte y en las carpetas de Drive: A1, A2 (naturalización), A3 … A8.
      v_fisica_largo := c.persona = 'fisica' and c.clave in ('focine_largo_ficcion', 'focine_largo_documental');

      insert into public.proyecto_documentos
        (program_id, convocatoria_id, grupo, grupo_nombre, codigo, nombre, especificacion,
         responsables, estado, fecha_limite, de_plantilla, orden)
      select
        v_prog, v_conv, d.grupo, d.grupo_nombre,
        case when v_fisica_largo and d.grupo = 'A' and d.aplica_si = 'persona_fisica' then
          case d.codigo when 'A1b' then 'A2' when 'A2' then 'A3' when 'A3' then 'A4' when 'A4' then 'A5'
                        when 'A5' then 'A6' when 'A6' then 'A7' when 'A7' then 'A8' else d.codigo end
        else d.codigo end,
        d.nombre, d.especificacion, d.responsable_sugerido,
        case when (d.aplica_si = 'rodaje_inconcluso' and not c.inconcluso)
               or d.especificacion ~* '^solo en su caso' then 'no_aplica' else 'pendiente' end,
        case when c.cierre is not null and d.dias_antes_cierre is not null
             then c.cierre - d.dias_antes_cierre end,
        true, d.orden
      from public.plantilla_documentos d
      where d.modalidad_id = v_mod.id
        and (d.aplica_si is null
             or d.aplica_si = 'rodaje_inconcluso'
             or d.aplica_si = 'persona_' || coalesce(c.persona, ''));

      raise notice '  Carpeta creada: % → %', r.titulo, v_nombre;
    end loop;
  end loop;

  -- ----------------------------------------------------------
  -- 5. Equipos
  --    producer     = produce, edita todo lo del proyecto
  --    collaborator = cambia estados, ligas y notas de los documentos
  --    Se ajusta después en la página del proyecto, en "Equipo".
  -- ----------------------------------------------------------
  create temp table _eq (email text, titulo text, rol text) on commit drop;
  insert into _eq values
    ('carlos@scopio.com.mx',              'GREEN GOLD',                 'producer'),
    ('willnmiller@gmail.com',             'GREEN GOLD',                 'producer'),
    ('selim.benzeghia@gmail.com',         'GREEN GOLD',                 'collaborator'),
    ('ivonnesernna@gmail.com',            'GREEN GOLD',                 'collaborator'),
    ('mariamondragongtagle@gmail.com',    'FUERA DE JUEGO',             'producer'),
    ('andreaapc3@gmail.com',              'ANTES DE APRENDER A FLOTAR', 'producer'),
    ('jimena@catatonia.tv',               'TORREONCITOS',               'producer'),
    ('catatoniacineproduccion@gmail.com', 'TORREONCITOS',               'collaborator'),
    ('diego.cuevas@casagori.mx',          'ARCHIVO PAOLO GORI',         'producer'),
    ('pablo.cuevas@casagori.mx',          'ARCHIVO PAOLO GORI',         'producer');

  for r in select * from _eq loop
    select id into v_user from auth.users where lower(email) = lower(r.email);
    select id into v_prog from public.programs where lower(name) = lower(r.titulo);
    if v_user is null then
      raise notice 'Sin cuenta todavía: % (no se agregó a %)', r.email, r.titulo;
    elsif v_prog is null then
      raise notice 'No existe el proyecto % (no se agregó a %)', r.titulo, r.email;
    else
      insert into public.program_members (program_id, user_id, role)
      values (v_prog, v_user, r.rol)
      on conflict (program_id, user_id) do nothing;
    end if;
  end loop;

  -- Nombre visible de cada persona en "Equipo"
  insert into public.user_profiles (user_id, email, full_name)
  select u.id, u.email, u.raw_user_meta_data->>'full_name'
    from auth.users u
   where lower(u.email) in (select lower(email) from _eq)
  on conflict (user_id) do update
    set full_name = coalesce(public.user_profiles.full_name, excluded.full_name);

  -- ----------------------------------------------------------
  -- 6. Candados y pendientes → "Qué falta" de la ficha (solo si está vacío)
  -- ----------------------------------------------------------
  update public.programs set whats_needed =
'CANDADOS Y PENDIENTES (reporte del 8 dic 2026)
1. Scopio tiene un EFICINE en proceso. Consultar a IMCINE si eso impide aplicar a FOCINE.
2. B13 (reportes de avance) es obligatoria por ser rodaje inconcluso: reportes de lo filmado, hojas de llamado o su equivalente, reportes de producción y gasto ejercido.
3. Para definir el monto faltan tres datos: si el trabajo previo de Sélim cuenta como largometraje (tope de 5 u 8 millones), el costo total del proyecto (para pedir 8 millones debe ser de al menos 10; para 5, de al menos 6.25) y cuánto se ha gastado y cómo se documenta.
4. Datos desconocidos: quién tiene los derechos, cuánto está filmado, liga de la carpeta de Drive.'
  where lower(name) = 'green gold' and coalesce(whats_needed, '') = '';

  update public.programs set whats_needed =
'CANDADOS Y PENDIENTES (reporte del 8 dic 2026)
1. Los derechos están hoy con Panda Producciones. Hace falta el contrato de cesión a favor de María (B5).
2. Confirmar el régimen fiscal de María (aceptados: Actividades Empresariales y Profesionales, RESICO o RIF) y que no sea socia de una empresa que participe en FOCINE.
3. B13 (reportes de avance) solo aplica a rodaje inconcluso: aquí queda como No aplica.
4. En los documentos de EFICINE el título aparece como "Fuera de Lugar"; el correcto es FUERA DE JUEGO.
Plan de rodaje acordado: del 2 de agosto al 10 de septiembre de 2027 (fechas de ejemplo), y edición hasta un primer armado antes del 30 de noviembre.'
  where lower(name) = 'fuera de juego' and coalesce(whats_needed, '') = '';

  update public.programs set whats_needed =
'CANDADOS Y PENDIENTES (reporte del 8 dic 2026)
1. Confirmar que Andrea no sea socia de una empresa que participe en FOCINE.
2. Dato desconocido: titularidad de los derechos del guion.
3. B13 (reportes de avance) solo aplica a rodaje inconcluso: aquí queda como No aplica.
4. Va a dos años (Producción 1 en 2027 y Producción 2 en 2028): el reparto del monto entre años se fija en el registro y no cambia. B12 lleva una pestaña por año y los presupuestos, columnas FOCINE 2027 y FOCINE 2028.
Plan de rodaje acordado: del 20 de septiembre al 29 de octubre de 2027 (fechas de ejemplo; dependen de la duración real).'
  where lower(name) = 'antes de aprender a flotar' and coalesce(whats_needed, '') = '';

  update public.programs set whats_needed =
'CANDADOS Y PENDIENTES (reporte del 8 dic 2026)
FOCINE POSTPRODUCCIÓN
1. Como ya tuvo FOCINE en producción, en edición, música y diseño sonoro solo puede pedir lo que falte por ejercer de esos rubros. Revisar con Jimena qué se pagó ya.
2. El reporte de costos (B11) lleva columna por fuente (FOCINE, EFICINE, ECAMC) si se ejercieron esos recursos.
3. El corte se entrega como enlace de Vimeo o YouTube (B15).
4. Se exige cuenta bancaria exclusiva para el recurso.
5. Quién firma: Jimena, persona física por confirmar.
EFICINE POSTPRODUCCIÓN
1. Productora responsable: debe ser socia de la ERPI y haber producido al menos un largometraje exhibido. Ni Paulina ni Jimena lo cumplen. Consultar a IMCINE.
2. Constituir la empresa (ERPI), con cuenta bancaria y saldo.
3. Ceder los derechos a favor de la empresa nueva (C2).
4. El estímulo no paga gastos anteriores a su obtención.
5. La ERPI aporta al menos 20% del costo total. FOCINE más EFICINE no pueden pasar de 80%.
6. El corte va en H264, con sello de agua de EFICINE y enlace con contraseña. Es un enlace distinto al de FOCINE.
7. Verificar el calendario EFICINE 2027 y si los formatos siguen vigentes.'
  where lower(name) = 'torreoncitos' and coalesce(whats_needed, '') = '';

  update public.programs set whats_needed =
'CANDADOS Y PENDIENTES (reporte del 8 dic 2026)
1. Elegibilidad: es un archivo fotográfico y las bases hablan de acervos cinematográficos o audiovisuales. Pedir asesoría a a.acervos@imcine.gob.mx.
2. Derechos: el Anexo 3 exige documentos que prueben quién es titular o quién autoriza. Parte del archivo está en el Archivo Manuel Toussaint de la UNAM.
3. Aportación propia obligatoria, en efectivo o en especie. Gastos administrativos máximo 10%, incluida la revisión contable (máximo 2%).
4. El nombre del proyecto debe escribirse idéntico en todos los documentos; falta decidirlo. "Archivo Paolo Gori" es título de trabajo.
5. Objetivos: hasta cinco actividades. Los entregables no pueden repetirse entre año 1 y año 2.
6. Datos desconocidos: representantes legales de Casa Gori, si su objeto social es cultural o audiovisual, volumen y estado del archivo.
7. Por decidir: firma Casa Gori (persona moral) o Paulina como persona física.'
  where lower(name) = 'archivo paolo gori' and coalesce(whats_needed, '') = '';
end $$;

commit;

-- ============================================================
-- Comprobación: cada proyecto con su empresa, carpetas, documentos y equipo
-- ============================================================
select
  p.name                                   as proyecto,
  o.name                                   as empresa,
  (select string_agg(c.nombre, ' + ' order by c.created_at)
     from public.proyecto_convocatorias c
    where c.program_id = p.id and c.nivel = 'principal')            as carpetas,
  (select count(*) from public.proyecto_documentos d
    where d.program_id = p.id and d.estado <> 'no_aplica')          as documentos,
  (select string_agg(u.email || ' (' || m.role || ')', ', ' order by u.email)
     from public.program_members m join auth.users u on u.id = m.user_id
    where m.program_id = p.id)                                      as equipo
from public.programs p
left join public.organizations o on o.id = p.org_id
where p.archivado = false
order by p.name;
