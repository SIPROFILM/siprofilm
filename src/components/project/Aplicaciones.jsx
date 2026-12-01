import { useState } from 'react'
import { safeUrl, shortDate, todayIso } from '../../lib/project'

/* Aplicaciones: festivales, labs y fondos chicos. Solo título, liga de Drive y fecha límite. */
export default function Aplicaciones({ items, canManage, onAdd, onRemove }) {
  const [form, setForm] = useState({ nombre: '', liga: '', cierre: '' })
  const [err, setErr] = useState('')
  const [confirmId, setConfirmId] = useState(null)
  const hoy = todayIso()

  async function add() {
    const nombre = form.nombre.trim(), liga = form.liga.trim()
    if (!nombre) return setErr('Ponle un título.')
    if (liga && !safeUrl(liga)) return setErr('La liga debe empezar con https://')
    setErr('')
    const ok = await onAdd({ nombre, liga: liga || null, cierre: form.cierre || null })
    if (ok) setForm({ nombre: '', liga: '', cierre: '' })
  }

  const sorted = [...items].sort((a, b) => (a.cierre || '9999').localeCompare(b.cierre || '9999'))

  return (
    <div>
      {sorted.length === 0 && <p className="cr-note" style={{ margin: '0 0 10px' }}>Todavía no hay aplicaciones.</p>}
      {sorted.map(a => {
        const past = a.cierre && a.cierre < hoy
        const url = safeUrl(a.liga)
        return (
          <div className={past ? 'cr-ap past' : 'cr-ap'} key={a.id}>
            <span className="n">{a.nombre}</span>
            <span className="f">{a.cierre ? shortDate(a.cierre) : 'Sin fecha'}</span>
            <span className="go">
              {url && <a className="open" href={url} target="_blank" rel="noopener noreferrer">Abrir ↗</a>}
              {canManage && (confirmId === a.id
                ? <button type="button" onClick={() => { setConfirmId(null); onRemove(a) }}>Sí, quitar</button>
                : <button type="button" onClick={() => setConfirmId(a.id)}>Quitar</button>)}
            </span>
          </div>
        )
      })}

      {canManage && (
        <div className="cr-apnew">
          <input type="text" placeholder="Título (festival, lab, fondo)" aria-label="Título de la aplicación"
                 value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} />
          <input type="url" placeholder="Liga de Drive" aria-label="Liga de Drive"
                 value={form.liga} onChange={e => setForm(f => ({ ...f, liga: e.target.value }))} />
          <input type="date" aria-label="Fecha límite"
                 value={form.cierre} onChange={e => setForm(f => ({ ...f, cierre: e.target.value }))} />
          <button type="button" className="cr-btn" style={{ fontSize: 11 }} onClick={add}>+ Agregar</button>
          {err && <small role="alert">{err}</small>}
        </div>
      )}
    </div>
  )
}
