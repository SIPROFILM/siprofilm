import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { OrgProvider, useOrg } from './context/OrgContext'
import Layout, { Legacy } from './components/Layout'
import Login from './pages/Login'
import Settings from './pages/Settings'
import ProjectPage from './pages/ProjectPage'
import ProjectIndex from './pages/ProjectIndex'
import NuevoProyecto from './pages/NuevoProyecto'
import Cuenta from './pages/Cuenta'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="cr" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span className="cr-note" style={{ margin: 0 }}>Cargando…</span>
    </div>
  )
  return user ? children : <Navigate to="/login" replace />
}

// Configuración conserva su diseño anterior (Legacy) hasta que se rediseñe.
const old = (el) => <Legacy>{el}</Legacy>

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Alta de proyecto: va antes que /programas/:id para que "nuevo" no se lea como un id */}
      <Route path="/programas/nuevo" element={
        <ProtectedRoute><Layout><SoloAdmin><NuevoProyecto /></SoloAdmin></Layout></ProtectedRoute>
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
              <Route path="cuenta" element={<Cuenta />} />
              <Route path="configuracion" element={<SoloAdmin>{old(<Settings />)}</SoloAdmin>} />
              {/* Las pantallas anteriores (Gestión, Dashboard, Programas, etc.) se retiraron:
                  sus direcciones viejas llevan a la página nueva. */}
              <Route path="programas/:id/gestion" element={<AGestion />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </ProtectedRoute>
      } />
    </Routes>
  )
}

// Configuración (Slack, branding) y el alta de proyectos son solo para la administradora.
function SoloAdmin({ children }) {
  const { isAdmin, loading } = useOrg()
  if (loading) return null
  return isAdmin ? children : <Navigate to="/" replace />
}

// Quien tenga guardada la dirección vieja de Gestión llega a la página del proyecto.
function AGestion() {
  const { id } = useParams()
  return <Navigate to={`/programas/${id}`} replace />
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
