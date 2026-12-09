import { Link } from 'react-router-dom'
import { useProjects } from '../hooks/useProjects'
import { shortDate } from '../lib/project'

const FORMATO = { largometraje: 'Largometraje', cortometraje: 'Cortometraje', acervo: 'Acervo', serie: 'Serie' }

/* Entrada de la administradora: todos los proyectos actuales, por empresa */
export default function ProjectIndex() {
  const { groups, loading } = useProjects()

  const withProjects = groups.filter(g => g.current.length > 0)
  const archived = groups.reduce((n, g) => n + g.archived.length, 0)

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
            <p style={{ marginTop: 22 }}>
              <Link to="/programas/nuevo" className="cr-btn">+ Nuevo proyecto</Link>
            </p>
          </div>
        )}

        {/* Lista corrida: todos los proyectos a la vista. La empresa va como etiqueta
            a la izquierda, solo en el primer renglón de cada una (estilo créditos). */}
        {withProjects.length > 0 && (
          <div className="cr-plist">
            {withProjects.map(g => g.current.map((p, i) => (
              <Link key={p.id} to={`/programas/${p.id}`} className={i === 0 ? 'pj first' : 'pj'}>
                <span className="o">{i === 0 ? g.org.name : ''}</span>
                <span className="t">{p.name}</span>
                <span className="m">
                  {[
                    p.director,
                    FORMATO[p.formato],
                    p.target_end_date ? `Cierre ${shortDate(p.target_end_date)}` : null,
                  ].filter(Boolean).join(' · ')}
                </span>
              </Link>
            )))}
          </div>
        )}
      </div>
    </div>
  )
}
