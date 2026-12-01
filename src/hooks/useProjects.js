import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useOrg } from '../context/OrgContext'
import { useProgramAccess } from './useProgramAccess'
import { isArchived } from '../lib/project'

/**
 * Todos los proyectos que la persona puede ver, de todas sus empresas,
 * agrupados por empresa y separados en actuales y archivo.
 * Devuelve { groups: [{ org, current: [], archived: [] }], loading }
 */
export function useProjects() {
  const { user } = useAuth()
  const { orgs } = useOrg()
  const { memberPrograms, isAdmin, loading: accessLoading } = useProgramAccess()
  const [programs, setPrograms] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) { setPrograms([]); setLoading(false); return }
    let alive = true
    async function load() {
      const { data, error } = await supabase
        .from('programs')
        .select('id, name, org_id, stage, status, director, target_end_date, created_at, archivado, formato, genero')
        .order('name', { ascending: true })
      if (!alive) return
      if (error) console.error('Error loading projects:', error)
      setPrograms(data || [])
      setLoading(false)
    }
    load()
    return () => { alive = false }
  }, [user?.id])

  const visible = isAdmin ? programs : programs.filter(p => memberPrograms.includes(p.id))

  const known = new Set(orgs.map(o => o.id))
  const groups = orgs.map(org => {
    const own = visible.filter(p => p.org_id === org.id)
    return { org, current: own.filter(p => !isArchived(p)), archived: own.filter(isArchived) }
  })
  const orphan = visible.filter(p => !p.org_id || !known.has(p.org_id))
  if (orphan.length > 0) {
    groups.push({
      org: { id: 'none', name: 'Empresa por definir' },
      current: orphan.filter(p => !isArchived(p)),
      archived: orphan.filter(isArchived),
    })
  }

  return { groups, loading: loading || accessLoading }
}
