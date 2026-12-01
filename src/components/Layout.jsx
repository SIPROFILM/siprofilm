import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useOrg } from '../context/OrgContext'
import { useProjects } from '../hooks/useProjects'
import CropMarks from './ui/CropMarks'

const adminItems = [
  { to: '/dashboard',     label: 'Dashboard'      },
  { to: '/programas',     label: 'Programas'      },
  { to: '/timeline',      label: 'Vista general'  },
  { to: '/reporte',       label: 'Reporte status' },
  { to: '/presupuesto',   label: 'Presupuesto'    },
  { to: '/participantes', label: 'Participantes'  },
  { to: '/configuracion', label: 'Configuración'  },
]

export default function Layout({ children }) {
  const { user, signOut } = useAuth()
  const { orgs, activeOrg, switchOrg } = useOrg()
  const { groups, loading } = useProjects()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)

  // Cerrar el menú móvil al cambiar de pantalla
  useEffect(() => { setOpen(false) }, [location.pathname])

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  const archivedCount = groups.reduce((n, g) => n + g.archived.length, 0)
  const itemCls = ({ isActive }) => (isActive ? 'it on' : 'it')
  const smallCls = ({ isActive }) => (isActive ? 'it sm on' : 'it sm')

  return (
    <div className="cr-shell">
      <CropMarks />

      <div className="cr cr-mtop">
        <Link to="/" style={{ textDecoration: 'none' }}>SIPROFILM</Link>
        <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open}>
          {open ? 'Cerrar' : 'Menú'}
        </button>
      </div>
      <div className={open ? 'cr-scrim open' : 'cr-scrim'} onClick={() => setOpen(false)} />

      <aside className={open ? 'cr cr-side open' : 'cr cr-side'}>
        <Link to="/" className="brand">SIPROFILM</Link>

        {/* Proyectos actuales, por empresa */}
        {groups.map(g => (
          <div className="grp" key={g.org.id}>
            <h4>{g.org.name}</h4>
            {g.current.length === 0
              ? <div className="none">{loading ? '…' : 'Sin proyectos'}</div>
              : g.current.map(p => (
                  <NavLink key={p.id} to={`/programas/${p.id}`} className={itemCls}>{p.name}</NavLink>
                ))}
          </div>
        ))}

        <div className="grp">
          <Link to="/programas/nuevo" className="cr-btn" style={{ fontSize: 11 }}>+ Nuevo proyecto</Link>
        </div>

        {/* Proyectos anteriores */}
        {archivedCount > 0 && (
          <details className="grp">
            <summary><span className="nm">Archivo</span><span className="ct">{archivedCount}</span></summary>
            {groups.filter(g => g.archived.length > 0).map(g => (
              <div key={g.org.id} style={{ margin: '6px 0 14px 14px' }}>
                <h4>{g.org.name}</h4>
                {g.archived.map(p => (
                  <NavLink key={p.id} to={`/programas/${p.id}`} className={smallCls}>{p.name}</NavLink>
                ))}
              </div>
            ))}
          </details>
        )}

        {/* Administración: las pantallas de gestión de siempre */}
        <details className="grp" open={adminItems.some(i => i.to === '/programas' ? location.pathname === '/programas' || location.pathname.endsWith('/gestion') : location.pathname.startsWith(i.to)) || undefined}>
          <summary><span className="nm">Administración</span></summary>
          <div style={{ margin: '6px 0 0 14px' }}>
            {orgs.length > 1 && activeOrg && (
              <label>
                <h4>Empresa activa</h4>
                <select value={activeOrg.id} onChange={e => switchOrg(e.target.value)}>
                  {orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </label>
            )}
            {adminItems.map(i => (
              <NavLink key={i.to} to={i.to} end={i.to === '/programas'} className={smallCls}>{i.label}</NavLink>
            ))}
          </div>
        </details>

        <div className="foot">
          <div>{user?.email}</div>
          <button type="button" className="cr-btn alt" style={{ fontSize: 10, marginTop: 8 }} onClick={handleSignOut}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="cr-main">
        {children}
      </main>
    </div>
  )
}

/* Envoltura para las pantallas que aún no pasan al estilo nuevo:
   conservan el tema oscuro anterior hasta que se migren una por una. */
export function Legacy({ children }) {
  return <div className="legacy-dark">{children}</div>
}

/* Componente reutilizable para encabezados de página */
export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-6 md:mb-8 gap-3">
      <div>
        <h1 className="text-lg md:text-xl font-display font-semibold text-sf-cream tracking-tight">{title}</h1>
        {subtitle && <p className="text-xs md:text-sm text-sf-muted mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

/* Breadcrumb simple */
export function Breadcrumb({ items }) {
  return (
    <nav className="flex items-center gap-1 text-xs text-sf-muted mb-6 font-mono">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <ChevronRight size={12} />}
          <span className={i === items.length - 1 ? 'text-sf-cream font-medium' : ''}>
            {item}
          </span>
        </span>
      ))}
    </nav>
  )
}
