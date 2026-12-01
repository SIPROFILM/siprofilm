import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { OrgProvider } from './context/OrgContext'
import Layout, { Legacy } from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import NewProgram from './pages/NewProgram'
import ProgramDetail from './pages/ProgramDetail'
import Participants from './pages/Participants'
import Settings from './pages/Settings'
import Timeline from './pages/Timeline'
import StatusReport from './pages/StatusReport'
import Programs from './pages/Programs'
import ProjectPage from './pages/ProjectPage'
import ProjectIndex from './pages/ProjectIndex'
import NuevoProyecto from './pages/NuevoProyecto'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="cr" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span className="cr-note" style={{ margin: 0 }}>Cargando…</span>
    </div>
  )
  return user ? children : <Navigate to="/login" replace />
}

// Las pantallas de gestión conservan su diseño anterior (Legacy) hasta que se migren.
const old = (el) => <Legacy>{el}</Legacy>

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Alta de proyecto: va antes que /programas/:id para que "nuevo" no se lea como un id */}
      <Route path="/programas/nuevo" element={
        <ProtectedRoute><Layout><NuevoProyecto /></Layout></ProtectedRoute>
      } />

      {/* Página de proyecto: pantalla completa, sin menú lateral */}
      <Route path="/programas/:id" element={
        <ProtectedRoute><ProjectPage /></ProtectedRoute>
      } />

      <Route path="/*" element={
        <ProtectedRoute>
          <Layout>
            <Routes>
              <Route index element={<ProjectIndex />} />
              <Route path="dashboard" element={old(<Dashboard />)} />
              <Route path="programas" element={old(<Programs />)} />
              <Route path="alta-anterior" element={old(<NewProgram />)} />
              <Route path="programas/:id/gestion" element={old(<ProgramDetail />)} />
              <Route path="presupuesto" element={old(<BudgetPlaceholder />)} />
              <Route path="participantes" element={old(<Participants />)} />
              <Route path="configuracion" element={old(<Settings />)} />
              <Route path="timeline" element={old(<Timeline />)} />
              <Route path="reporte" element={old(<StatusReport />)} />
            </Routes>
          </Layout>
        </ProtectedRoute>
      } />
    </Routes>
  )
}

// Placeholder para presupuestos (próxima iteración)
function BudgetPlaceholder() {
  return (
    <div className="p-6 md:p-10 max-w-2xl">
      <h1 className="text-lg md:text-xl font-display font-semibold text-sf-cream tracking-tight mb-1">Presupuesto</h1>
      <p className="text-xs md:text-sm text-sf-muted mb-6">
        Control de costos por programa y vista general de la organización.
      </p>
      <div className="rounded-xl p-8 text-center text-sf-muted text-sm"
           style={{ background: 'rgba(199,191,239,0.06)', border: '1px solid rgba(199,191,239,0.1)' }}>
        <span className="text-sf-pink font-mono text-xs font-medium">EN CONSTRUCCIÓN</span>
        <p className="mt-2 text-sf-muted text-xs">Próxima iteración — presupuestos por programa con categorías de gasto.</p>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <OrgProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </OrgProvider>
    </AuthProvider>
  )
}
