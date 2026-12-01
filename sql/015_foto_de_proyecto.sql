-- ============================================================
-- 015 · Foto del proyecto
-- ============================================================
--   1. Columna nueva en programs: foto_path (dónde quedó guardada la foto).
--   2. Un espacio PRIVADO en Supabase Storage llamado "proyectos".
--   3. Reglas: ve la foto quien puede ver el proyecto;
--      la sube, cambia o quita quien puede administrarlo.
--
-- Se puede correr más de una vez sin problema.
-- ============================================================

-- 1. Columna
alter table public.programs add column if not exists foto_path text;
comment on column public.programs.foto_path is 'Ruta de la foto en el bucket privado "proyectos": <id del proyecto>/foto-<n>.jpg';

-- 2. Espacio privado, solo imágenes, máximo 5 MB por archivo
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proyectos', 'proyectos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 3. De la ruta del archivo saca a qué proyecto pertenece (la primera carpeta es el id).
create or replace function public.sf_storage_program(p_name text)
returns uuid language sql immutable set search_path = public as $$
  select case
    when split_part(p_name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(p_name, '/', 1)::uuid
  end;
$$;
revoke all on function public.sf_storage_program(text) from public, anon;
grant execute on function public.sf_storage_program(text) to authenticated;

drop policy if exists "sf_fotos_select" on storage.objects;
drop policy if exists "sf_fotos_insert" on storage.objects;
drop policy if exists "sf_fotos_update" on storage.objects;
drop policy if exists "sf_fotos_delete" on storage.objects;

create policy "sf_fotos_select" on storage.objects for select to authenticated
  using (bucket_id = 'proyectos' and public.sf_can_see_program(public.sf_storage_program(name)));
create policy "sf_fotos_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'proyectos' and public.sf_can_edit_program(public.sf_storage_program(name)));
create policy "sf_fotos_update" on storage.objects for update to authenticated
  using (bucket_id = 'proyectos' and public.sf_can_edit_program(public.sf_storage_program(name)))
  with check (bucket_id = 'proyectos' and public.sf_can_edit_program(public.sf_storage_program(name)));
create policy "sf_fotos_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'proyectos' and public.sf_can_edit_program(public.sf_storage_program(name)));
