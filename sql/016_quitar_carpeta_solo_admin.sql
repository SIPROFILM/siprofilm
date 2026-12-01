-- ============================================================
-- 016 · Quitar una carpeta FOCINE/EFICINE: solo la administradora
-- ============================================================
-- Antes: cualquiera que administrara el proyecto (por ejemplo, un
-- productor invitado) podía borrar la carpeta completa.
-- Ahora: solo quien es administradora de la empresa del proyecto
-- (hoy, Paulina). En proyectos sin empresa, cualquier administradora.
-- Las Aplicaciones (festivales, labs) las sigue pudiendo quitar
-- quien administra el proyecto.
--
-- Se puede correr más de una vez sin problema.
-- ============================================================

create or replace function public.sf_is_program_master(p_program uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from programs p
    where p.id = p_program
      and ((p.org_id is not null and sf_is_org_admin(p.org_id))
           or (p.org_id is null and sf_is_any_admin()))
  );
$$;
revoke all on function public.sf_is_program_master(uuid) from public, anon;
grant execute on function public.sf_is_program_master(uuid) to authenticated;

drop policy if exists "sf_pconv_delete" on public.proyecto_convocatorias;
create policy "sf_pconv_delete" on public.proyecto_convocatorias for delete to authenticated
  using (
    sf_is_program_master(program_id)
    or (nivel = 'aplicacion' and sf_can_edit_program(program_id))
  );
