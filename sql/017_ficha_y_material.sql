-- ============================================================
-- 017 · Ficha con renglones libres, Material (ligas y PDFs) y logos
-- ============================================================
--   1. programs.ficha_extra: créditos que se agregan a mano
--      (producción ejecutiva, fotografía, "otro"...).
--   2. programs.materiales: ligas y PDFs del proyecto.
--   3. programs.logos: hasta 4 logos de casas productoras.
--   4. El espacio privado "proyectos" ahora también acepta PDF,
--      hasta 20 MB por archivo. Las reglas de quién ve y quién
--      sube son las mismas del 015.
--
-- Se puede correr más de una vez sin problema.
-- ============================================================

alter table public.programs add column if not exists ficha_extra jsonb not null default '[]'::jsonb;
alter table public.programs add column if not exists materiales  jsonb not null default '[]'::jsonb;
alter table public.programs add column if not exists logos       jsonb not null default '[]'::jsonb;

alter table public.programs drop constraint if exists programs_logos_max;
alter table public.programs add constraint programs_logos_max check (jsonb_array_length(logos) <= 4);

comment on column public.programs.ficha_extra is 'Renglones libres de la ficha: [{id, label, value}]';
comment on column public.programs.logos       is 'Logos de casas productoras, ya convertidos a tinta azul: [{id, path}] (máximo 4)';
comment on column public.programs.materiales  is 'Ligas y PDFs del proyecto: [{id, titulo, url}] o [{id, titulo, path}] (path = archivo en el bucket "proyectos")';

update storage.buckets
   set file_size_limit = 20971520,
       allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf']
 where id = 'proyectos';
