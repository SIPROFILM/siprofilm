-- ============================================================
-- 014 · Arreglo: no dejaba crear proyectos nuevos
-- ============================================================
-- Qué pasaba: al crear un proyecto, la app lo guarda y lo vuelve a leer
-- en el mismo paso. La regla de "quién puede ver un proyecto" lo buscaba
-- en la tabla cuando todavía no terminaba de guardarse, no lo encontraba
-- y Supabase rechazaba el alta completa.
--
-- Qué cambia: la misma regla, pero revisa los datos del propio renglón
-- en lugar de ir a buscarlo. Nadie ve ni más ni menos que antes.
--
-- Se puede correr más de una vez sin problema.
-- ============================================================

drop policy if exists "sf_programs_select" on public.programs;

create policy "sf_programs_select" on public.programs for select to authenticated
  using (
    (org_id is not null and sf_is_org_member(org_id))
    or (org_id is null and (sf_is_any_admin() or created_by = auth.uid()))
    or sf_program_role(id) is not null
  );
