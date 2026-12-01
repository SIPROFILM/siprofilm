import { useMemo, useState } from 'react'
import { MESES, iso, todayIso } from '../../lib/project'

const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

/**
 * Calendario literal de dos meses. Cada entrega es un punto bajo su fecha
 * (más grande si vencen más cosas). Al tocar un día se ve qué vence y quién.
 *
 * due:     { 'yyyy-mm-dd': [{ name, who, done }] }
 * closing: 'yyyy-mm-dd' del cierre (se pinta en rojo), opcional
 */
export default function TwoMonthCalendar({ due, closing }) {
  const today = todayIso()
  const keys = useMemo(() => Object.keys(due).sort(), [due])

  // Día que se muestra al abrir: la siguiente fecha con algo pendiente; si no hay, hoy
  const firstPick = useMemo(() => {
    const next = keys.find(k => k >= today && due[k].some(x => !x.done))
    return next || today
  }, [keys, due, today])

  const [picked, setPicked] = useState(null)
  const [shift, setShift]   = useState(0)
  const selected = picked || firstPick

  const now = new Date()
  const months = [0, 1].map(i => {
    const d = new Date(now.getFullYear(), now.getMonth() + shift + i, 1)
    return [d.getFullYear(), d.getMonth()]
  })

  const [sy, sm, sd] = selected.split('-')
  const items = due[selected] || []

  return (
    <div className="cr-cal">
      <div>
        <div className="cr-months">
          {months.map(([y, m]) => {
            const first = (new Date(y, m, 1).getDay() + 6) % 7
            const count = new Date(y, m + 1, 0).getDate()
            return (
              <div className="cr-mo" key={`${y}-${m}`}>
                <h3>{MESES[m]} {y}</h3>
                <div className="cr-grid">
                  {DIAS.map((w, i) => <span className="w" key={i}>{w}</span>)}
                  {Array.from({ length: first }, (_, i) => <span key={`b${i}`} />)}
                  {Array.from({ length: count }, (_, i) => {
                    const d = i + 1
                    const k = iso(y, m, d)
                    const n = (due[k] || []).length
                    const size = Math.min(4 + n * 1.6, 14)
                    const cls = [
                      k < today ? 'past' : '',
                      k === today ? 'today' : '',
                      k === closing ? 'end' : '',
                      n ? 'has' : '',
                      k === selected ? 'sel' : '',
                    ].filter(Boolean).join(' ')
                    return (
                      <button
                        type="button"
                        key={k}
                        className={cls}
                        tabIndex={n ? 0 : -1}
                        aria-label={n ? `${d} de ${MESES[m]}: ${n} ${n === 1 ? 'entrega' : 'entregas'}` : undefined}
                        onClick={n ? () => setPicked(k) : undefined}
                      >
                        {d}
                        {n > 0 && <i className="p" style={{ width: size, height: size }} />}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
        <div className="cr-calnav">
          <button type="button" onClick={() => setShift(s => s - 1)}>← Antes</button>
          {shift !== 0 && <button type="button" onClick={() => setShift(0)}>Hoy</button>}
          <button type="button" onClick={() => setShift(s => s + 1)}>Después →</button>
        </div>
      </div>

      <div>
        <div className={selected === closing ? 'cr-dd dl' : 'cr-dd'}>{sd} . {sm} . {sy}</div>
        {items.length === 0 ? (
          <p className="cr-note" style={{ margin: 0 }}>Nada vence este día.</p>
        ) : (
          <ul className="cr-due">
            {items.map((x, i) => (
              <li key={i} className={x.done ? 'done' : undefined}>
                {x.name}
                <small>{[x.who, x.done ? 'Entregado' : null].filter(Boolean).join(' · ') || 'Sin responsable'}</small>
              </li>
            ))}
          </ul>
        )}
        <p className="cr-note">Cada punto es una entrega. Toca un día para ver qué vence y quién.</p>
      </div>
    </div>
  )
}
