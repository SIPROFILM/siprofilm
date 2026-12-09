import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useOrg } from '../context/OrgContext'
import { useProjects } from '../hooks/useProjects'
import { dayMonth, shortDate, todayIso } from '../lib/project'

const FORMATO = { largometraje: 'Largometraje', cortometraje: 'Cortometraje', acervo: 'Acervo', serie: 'Serie' }

/* Portada: todos los proyectos actuales en una sola lista, con el avance de su
   carpeta y su próxima entrega. Quien solo tiene un proyecto entra directo a él. */
export default function ProjectIndex() {
  const { groups, loading } = useProjects()
  const { isAdmin, loading: orgLoading } = useOrg()
  const [docs, setDocs] = useState([])

  const withProjects = groups.filter(g => g.current.length > 0)
  const current = withProjects.flatMap(g => g.current)
  const archived = groups.reduce((n, g) => n + g.archived.length, 0)
  const ids = current.map(p => p.id).sort().join(',')

  // Documentos de carpeta de los proyectos a la vista: de ahí salen el avance y lo que sigue.
  useEffect(() => {
    if (!ids) { setDocs([]); return }
    let alive = true
    supabase.from('proyecto_documentos')
      .select('program_id, estado, fecha_limite, parent_id')
      .in('program_id', ids.split(','))
      .then(({ data }) => { if (alive) setDocs(data || []) })
    return () => { alive = false }
  }, [ids])

  const resumen = useMemo(() => {
    const hoy = todayIso()
    const map = {}
    docs.forEach(d => {
      if (d.parent_id || d.estado === 'no_aplica') return
      const r = map[d.program_id] || (map[d.program_id] = { total: 0, done: 0, next: null, late: 0 })
      r.total++
      if (d.estado === 'listo') { r.done++; return }
      if (!d.fecha_limite) return
      if (d.fecha_limite < hoy) r.late++
      else if (!r.next || d.fecha_limite < r.next) r.next = d.fecha_limite
    })
    return map
  }, [docs])

  // Equipo con un solo proyecto: no necesita portada.
  if (!loading && !orgLoading && !isAdmin && current.length === 1 && archived === 0) {
    return <Navigate to={`/programas/${current[0].id}`} replace />
  }

  return (
    <div className="cr">
      <div className="cr-wrap cr-index">
        <div className="cr-top" style={{ paddingTop: 0 }}>
          <span>SIPROFILM / Proyectos</span>
        </div>

        {loading && <p className="cr-note" style={{ marginTop: '8vh' }}>Cargando…</p>}

        {!loading && withProjects.length === 0 && (
          <div style={{ marginTop: '8vh' }}>
            <p className="cr-note">
              Todavía no hay proyectos nuevos.
              {archived > 0 ? ` Los ${archived} anteriores están en Archivo, en el menú.` : ''}
            </p>
            {isAdmin && (
              <p style={{ marginTop: 22 }}>
                <Link to="/programas/nuevo" className="cr-btn">+ Nuevo proyecto</Link>
              </p>
            )}
          </div>
        )}

        {/* Lista corrida: todos los proyectos a la vista. La empresa va como etiqueta
            a la izquierda, solo en el primer renglón de cada una (estilo créditos). */}
        {withProjects.length > 0 && (
          <div className="cr-plist">
            {withProjects.map(g => g.current.map((p, i) => {
              const r = resumen[p.id]
              return (
                <Link key={p.id} to={`/programas/${p.id}`} className={i === 0 ? 'pj first' : 'pj'}>
                  <span className="o">{i === 0 ? g.org.name : ''}</span>
                  <span className="t">
                    {p.name}
                    <small>{[p.director, FORMATO[p.formato]].filter(Boolean).join(' · ')}</small>
                  </span>
                  <span className="m">
                    {r && r.total > 0 && <span>Carpeta {r.done}/{r.total}</span>}
                    {r && r.late > 0 && <span className="late">{r.late} {r.late === 1 ? 'vencida' : 'vencidas'}</span>}
                    {r && r.next && <span>Sigue {dayMonth(r.next)}</span>}
                    {p.target_end_date && <span>Cierre {shortDate(p.target_end_date)}</span>}
                  </span>
                </Link>
              )
            }))}
          </div>
        )}
      </div>
    </div>
  )
}
