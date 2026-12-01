import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import CropMarks from '../components/ui/CropMarks'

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
      setError('Email o contraseña incorrectos.')
    } else {
      navigate('/')
    }
    setLoading(false)
  }

  return (
    <div className="cr cr-cover">
      <CropMarks />
      <main className="cr-wrap cr-login">
        <div className="cr-top" style={{ padding: 0, marginBottom: '5vh' }}>
          <span>Sistema de producción</span>
        </div>
        <h1>Siprofilm</h1>

        <form onSubmit={handleSubmit}>
          <label className="cr-field">
            <span>Usuario (email)</span>
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </label>
          <label className="cr-field">
            <span>Contraseña</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </label>

          {error && <p className="cr-note cr-stop" role="alert" style={{ margin: 0, color: 'var(--stop)' }}>{error}</p>}

          <div>
            <button type="submit" className="cr-btn" disabled={loading}>
              {loading ? 'Entrando…' : 'Entrar'}
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}
