import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const MIN = 8

/* Mi cuenta: cada persona cambia aquí la clave temporal que recibió. */
export default function Cuenta() {
  const { user } = useAuth()
  const [nueva, setNueva]     = useState('')
  const [repite, setRepite]   = useState('')
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState('')
  const [listo, setListo]     = useState(false)

  async function guardar(e) {
    e.preventDefault()
    setError('')
    setListo(false)
    if (nueva.length < MIN) return setError(`La clave necesita al menos ${MIN} caracteres.`)
    if (nueva !== repite) return setError('Las dos claves no coinciden.')
    setSaving(true)
    const { error: err } = await supabase.auth.updateUser({ password: nueva })
    setSaving(false)
    if (err) {
      console.error('Cambiar clave:', err)
      return setError(
        /different from the old/i.test(err.message || '')
          ? 'La clave nueva tiene que ser distinta a la actual.'
          : 'No se pudo cambiar la clave. Intenta de nuevo.'
      )
    }
    setNueva('')
    setRepite('')
    setListo(true)
  }

  return (
    <div className="cr">
      <div className="cr-wrap cr-index">
        <div className="cr-top" style={{ paddingTop: 0 }}>
          <span><Link to="/">SIPROFILM</Link> / Mi cuenta</span>
        </div>

        <form className="cr-form" onSubmit={guardar} style={{ maxWidth: 420 }}>
          <div>
            <h2 className="cr-h2">Cambiar clave</h2>
            <p className="cr-note" style={{ margin: 0 }}>{user?.email}</p>
          </div>

          <label className="cr-field">
            <span>Clave nueva</span>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={nueva}
              onChange={e => { setNueva(e.target.value); setError(''); setListo(false) }}
            />
          </label>

          <label className="cr-field">
            <span>Repite la clave nueva</span>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={repite}
              onChange={e => { setRepite(e.target.value); setError(''); setListo(false) }}
            />
          </label>

          <div>
            <button type="submit" className="cr-btn" disabled={saving || !nueva || !repite}>
              {saving ? 'Guardando…' : 'Guardar clave'}
            </button>
          </div>

          {error && <p className="cr-err" role="alert">{error}</p>}
          {listo && <p className="cr-note" role="status" style={{ margin: 0, color: 'var(--ink)' }}>Clave actualizada. Úsala la próxima vez que entres.</p>}
          <p className="cr-note" style={{ margin: 0 }}>Mínimo {MIN} caracteres. Nadie más la ve, ni la administradora.</p>
        </form>
      </div>
    </div>
  )
}
