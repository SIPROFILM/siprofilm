import { safeUrl } from '../../lib/project'

/* Estados de un documento de carpeta. Un solo camino, de izquierda a derecha. */
export const DOC_STATES = {
  pendiente: 'Sin empezar',
  proceso:   'En proceso',
  revision:  'En revisión',
  listo:     'Listo',
  no_aplica: 'No aplica',
}

function counts(docs) {
  const real = docs.filter(d => d.state !== 'no_aplica')
  return { total: real.length, done: real.filter(d => d.state === 'listo').length }
}

function Action({ doc, canEdit, onLink }) {
  const url = safeUrl(doc.final_url) || safeUrl(doc.editable_url)
  if (url) return <a href={url} target="_blank" rel="noopener noreferrer">Abrir ↗</a>
  if (doc.state === 'no_aplica' || !canEdit) return null
  return <button type="button" onClick={e => { e.preventDefault(); onLink?.(doc) }}>Ligar</button>
}

function StateLabel({ state }) {
  const cls = state === 'listo' ? 's ok' : state === 'pendiente' ? 's' : state === 'no_aplica' ? 's na' : 's b'
  return <span className={cls}>{DOC_STATES[state] || state}</span>
}

/* Un renglón: lo esencial a la vista; lo demás se abre con un clic. */
function DocRow({ doc, canEdit, onLink }) {
  const kids = doc.children || []
  const k = counts(kids)
  const hasMore = doc.spec || doc.notes || kids.length > 0 || doc.cover || doc.editable_url || doc.final_url
  const head = (
    <>
      <span className="c">{doc.code}</span>
      <span className="n">
        {doc.priority === 'maxima' && <i className="pri" title="Prioridad máxima" aria-label="Prioridad máxima" />}
        {doc.name}
        {kids.length > 0 && <small> · {k.done}/{k.total}</small>}
      </span>
      <span className="who">{doc.who || ''}</span>
      <StateLabel state={doc.state} />
      <span className="go"><Action doc={doc} canEdit={canEdit} onLink={onLink} /></span>
    </>
  )
  if (!hasMore) return <div className={doc.state === 'no_aplica' ? 'cr-fx na' : 'cr-fx'}>{head}</div>
  return (
    <details className="cr-fxd">
      <summary className={doc.state === 'no_aplica' ? 'cr-fx na' : 'cr-fx'}>{head}</summary>
      <div className="cr-fxin">
        {doc.spec && <p><b>Lo que pide</b>{doc.spec}</p>}
        {doc.notes && <p><b>Notas</b><span className="hand">{doc.notes}</span></p>}
        {(doc.cover || doc.editable_url || doc.final_url) && (
          <p>
            <b>Archivos</b>
            {safeUrl(doc.editable_url) && <a href={safeUrl(doc.editable_url)} target="_blank" rel="noopener noreferrer">Editable ↗</a>}
            {safeUrl(doc.final_url) && <a href={safeUrl(doc.final_url)} target="_blank" rel="noopener noreferrer">Final ↗</a>}
            {doc.cover && <span>Portada: {doc.cover === 'lista' ? 'lista' : doc.cover === 'no_aplica' ? 'no aplica' : 'falta'}</span>}
          </p>
        )}
        {kids.map(ch => <DocRow key={ch.code} doc={ch} canEdit={canEdit} onLink={onLink} />)}
      </div>
    </details>
  )
}

/**
 * Carpeta de una convocatoria: grupos (A, B…) con sus documentos.
 * groups: [{ key, name, docs: [{ code, name, who, state, priority, spec, notes,
 *            editable_url, final_url, cover, children: [...] }] }]
 */
export default function Carpeta({ groups, canEdit = false, onLink }) {
  return (
    <div>
      {groups.map(g => {
        const k = counts(g.docs)
        return (
          <details key={g.key}>
            <summary>
              <span className="nm">{g.key}  {g.name}</span>
              <span className="ct">{k.done} de {k.total} listos</span>
            </summary>
            <div className="cr-in">
              {g.docs.map(d => <DocRow key={d.code} doc={d} canEdit={canEdit} onLink={onLink} />)}
            </div>
          </details>
        )
      })}
    </div>
  )
}
