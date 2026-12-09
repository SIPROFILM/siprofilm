import { useMemo, useState } from 'react'
import { dayMonth, todayIso } from '../../lib/project'
import { DOC_STATES } from './Carpeta'

const CUANTOS = 5

/* Abre lo que haga falta (carpeta, grupo y documento) y lleva la vista hasta ahí. */
export function abrirEnPagina(elementId) {
  const el = document.getElementById(elementId)
  if (!el) return
  for (let p = el; p; p = p.parentElement) {
    if (p.tagName === 'DETAILS') p.open = true
  }
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

/**
 * "Lo que sigue": las próximas entregas de la carpeta, para no tener que
 * abrir todo y buscar. Se puede ver solo lo de un área (Dirección, Producción…);
 * la elección se recuerda en este navegador.
 *
 * docs:       documentos del proyecto (todas sus carpetas)
 * storageKey: dónde recordar el área elegida
 * primero:    renglón extra al inicio (por ejemplo, el cuestionario)
 */
export default function Sigue({ docs, storageKey, primero = null }) {
  const today = todayIso()

  const pendientes = useMemo(() => docs
    .filter(d => !d.parent_id && d.fecha_limite && d.estado !== 'listo' && d.estado !== 'no_aplica')
    .sort((a, b) => a.fecha_limite.localeCompare(b.fecha_limite) || (a.orden || 0) - (b.orden || 0)),
  [docs])

  const areas = useMemo(() => [...new Set(pendientes.map(d => (d.responsables || '').trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'es')), [pendientes])

  const [area, setArea] = useState(() => {
    try { return localStorage.getItem(storageKey) || '' } catch (_) { return '' }
  })
  const activa = areas.includes(area) ? area : ''

  function elegir(a) {
    setArea(a)
    try { a ? localStorage.setItem(storageKey, a) : localStorage.removeItem(storageKey) } catch (_) { /* sin memoria, no pasa nada */ }
  }

  if (pendientes.length === 0 && !primero) return null

  const lista = activa ? pendientes.filter(d => (d.responsables || '').trim() === activa) : pendientes
  const vista = lista.slice(0, CUANTOS)

  return (
    <section className="cr-next" aria-label="Lo que sigue">
      <div className="hd">
        <h2 className="cr-h2">Lo que sigue</h2>
        {areas.length > 1 && (
          <div className="chips" role="group" aria-label="Ver entregas de">
            <button type="button" className={activa === '' ? 'on' : undefined} onClick={() => elegir('')}>Todo</button>
            {areas.map(a => (
              <button type="button" key={a} className={activa === a ? 'on' : undefined} onClick={() => elegir(a)}>{a}</button>
            ))}
          </div>
        )}
      </div>

      <ol>
        {primero}
        {vista.map(d => {
          const late = d.fecha_limite < today
          return (
            <li key={d.id}>
              <span className={late ? 'd late' : 'd'}>{late ? 'Venció ' : ''}{dayMonth(d.fecha_limite)}</span>
              <span className="t">
                {[d.codigo, d.nombre].filter(Boolean).join(' · ')}
                <small>{[d.responsables, DOC_STATES[d.estado]].filter(Boolean).join(' · ')}</small>
              </span>
              <button type="button" className="go" onClick={() => abrirEnPagina(`doc-${d.id}`)}>Abrir</button>
            </li>
          )
        })}
      </ol>

      {lista.length === 0 && (
        <p className="cr-note" style={{ margin: 0 }}>Nada pendiente con fecha{activa ? ` para ${activa}` : ''}.</p>
      )}
      {lista.length > vista.length && (
        <p className="cr-note">Y {lista.length - vista.length} más en la carpeta.</p>
      )}
    </section>
  )
}
