import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import CropMarks from '../components/ui/CropMarks'

const MES = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC']

export default function Login() {
  const { signIn } = useAuth()
  const navigate   = useNavigate()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error: err } = await signIn(email, password)
    if (err) {
      setError('Usuario o clave incorrectos.')
    } else {
      navigate('/')
    }
    setLoading(false)
  }

  const now = new Date()
  const fecha = `${String(now.getDate()).padStart(2, '0')} ${MES[now.getMonth()]} .${String(now.getFullYear()).slice(2)}`

  return (
    <div className="cr cr-cover">
      <CropMarks />
      <main className="cr-tag">
        <h1>Siprofilm</h1>

        <form onSubmit={handleSubmit}>
          <label className="r">
            <span>Usuario</span>
            <input
              type="email"
              required
              autoComplete="username"
              aria-label="Usuario (email)"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </label>
          <label className="r">
            <span>Clave</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              aria-label="Clave"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </label>
          <div className="r">
            <span>Fecha</span>
            <span className="dim">{fecha}</span>
          </div>

          <div className="go">
            <button type="submit" disabled={loading}>{loading ? 'Entrando…' : 'Entrar'}</button>
          </div>
          <p className="err" role="alert">{error}</p>
        </form>

        <div className="fine">
          <b>Sistema de producción</b>
          Proyectos audiovisuales<br />
          CAPRO {now.getFullYear()}©
        </div>
      </main>
    </div>
  )
}
