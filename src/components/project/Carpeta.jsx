import { useEffect, useRef, useState } from 'react'
import { dayMonth, safeUrl, todayIso } from '../../lib/project'

/* Estados de un documento de carpeta: un solo camino, más "No aplica". */
export const DOC_STATES = {
  pendiente: 'Sin empezar',
  proceso:   'En proceso',
  revision:  'En revisión',
  listo:     'Listo',
  no_aplica: 'No aplica',
}

/* Prioridad en semáforo: verde, amarillo, rojo */
export const PRIORITY = { baja: 'Baja', media: 'Media', maxima: 'Máxima' }

export function carpetaCounts(docs) {
  const real = docs.filter(d => d.estado !== 'no_aplica')
  return { total: real.length, done: real.filter(d => d.estado === 'listo').length }
}

/* Agrupa los documentos de una convocatoria: grupos (A, B…) → documentos → sub-documentos */
export function buildGroups(docs) {
  const byParent = {}
  docs.forEach(d => { if (d.parent_id) (byParent[d.parent_id] = byParent[d.parent_id] || []).push(d) })
  const sort = (a, b) => (a.orden - b.orden) || String(a.codigo || '').localeCompare(String(b.codigo || ''), 'es', { numeric: true })
  const groups = []
  docs.filter(d => !d.parent_id).sort(sort).forEach(d => {
    const key = d.grupo || '·'
    let g = groups.find(x => x.key === key)
    if (!g) { g = { key, name: d.grupo_nombre || 'Documentos', docs: [] }; groups.push(g) }
    g.docs.push({ ...d, children: (byParent[d.id] || []).sort(sort) })
  })
  return groups
}

/* Campo de texto que guarda al salir, solo si cambió */
function Field({ label, value, onSave, type = 'text', placeholder, validate, area = false, autoFocus = false, onDone, inputRef }) {
  const [v, setV] = useState(value || '')
  const [err, setErr] = useState('')
  useEffect(() => { setV(value || '') }, [value])
  function commit() {
    const next = v.trim()
    if (next === (value || '')) { onDone?.(); return }
    if (next && validate && !validate(next)) { setErr('Debe ser una liga que empiece con https://'); return }
    setErr('')
    onSave(next || null)
    onDone?.()
  }
  const props = {
    value: v, placeholder, autoFocus,
    onChange: e => { setV(e.target.value); if (err) setErr('') },
    onBlur: commit,
  }
  return (
    <label className="cr-ed">
      <b>{label}</b>
      {area ? <textarea rows={2} ref={inputRef} {...props} /> : <input type={type} ref={inputRef} {...props} />}
      {err && <small role="alert">{err}</small>}
    </label>
  )
}

/* Liga de Drive: una vez puesta, no se muestra la dirección, solo "Abrir" y "Editar". */
function LinkField({ label, value, placeholder, onSave, inputRef }) {
  const [editing, setEditing] = useState(false)
  const url = safeUrl(value)
  if (!url || editing) {
    return <Field label={label} value={value} placeholder={placeholder} validate={u => !!safeUrl(u)}
                  autoFocus={editing} onSave={onSave} onDone={() => setEditing(false)} inputRef={inputRef} />
  }
  return (
    <div className="cr-ed cr-lk">
      <b>{label}</b>
      <span>
        <a href={url} target="_blank" rel="noopener noreferrer">Abrir ↗</a>
        <button type="button" className="cr-linkbtn" onClick={() => setEditing(true)}>Editar</button>
      </span>
    </div>
  )
}

function Pick({ label, value, options, onChange, empty }) {
  return (
    <label className="cr-ed short">
      <b>{label}</b>
      <select value={value || ''} onChange={e => onChange(e.target.value || null)}>
        {empty !== undefined && <option value="">{empty}</option>}
        {Object.entries(options).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </select>
    </label>
  )
}

function StateLabel({ estado }) {
  const cls = estado === 'listo' ? 's ok' : estado === 'pendiente' ? 's' : estado === 'no_aplica' ? 's na' : 's b'
  return <span className={cls}>{DOC_STATES[estado] || estado}</span>
}

function AddLine({ label, placeholder, onAdd }) {
  const [v, setV] = useState('')
  function add() { const n = v.trim(); if (!n) return; onAdd(n); setV('') }
  return (
    <div className="cr-add">
      <input
        type="text" value={v} placeholder={placeholder} aria-label={label}
        onChange={e => setV(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
      />
      <button type="button" onClick={add}>{label}</button>
    </div>
  )
}

/* Un renglón: lo esencial a la vista; lo demás (y la edición) se abre con un clic. */
function DocRow({ doc, perms, actions, people = {}, isChild = false }) {
  const [confirm, setConfirm] = useState(false)
  const detRef = useRef(null)
  const linkRef = useRef(null)
  const kids = doc.children || []
  const k = carpetaCounts(kids)
  const url = safeUrl(doc.liga_final) || safeUrl(doc.liga_editable)
  const na = doc.estado === 'no_aplica'
  const late = doc.fecha_limite && doc.fecha_limite < todayIso() && doc.estado !== 'listo' && !na
  const hasMore = perms.deliver || doc.especificacion || doc.notas || kids.length > 0 || url
  // En teléfono no caben las columnas de responsable y fecha: van en un renglón propio.
  const mob = na ? '' : [!isChild && doc.responsables, doc.fecha_limite && dayMonth(doc.fecha_limite)].filter(Boolean).join(' · ')

  // "Ligar" abre el documento y deja el cursor listo para pegar la liga de Drive.
  function ligar(e) {
    e.preventDefault()
    e.stopPropagation()
    if (detRef.current) detRef.current.open = true
    setTimeout(() => linkRef.current?.focus(), 0)
  }

  const head = (
    <>
      <span className="c">{doc.codigo}</span>
      <span className="n">
        {PRIORITY[doc.prioridad] && !na && (
          <i className={`pri ${doc.prioridad}`} title={`Prioridad ${PRIORITY[doc.prioridad].toLowerCase()}`} />
        )}
        {doc.nombre}
        {kids.length > 0 && <small> · {k.done}/{k.total}</small>}
      </span>
      {!isChild && <span className="who">{doc.responsables || ''}</span>}
      <StateLabel estado={doc.estado} />
      <span className={late ? 'f late' : 'f'}>{doc.fecha_limite && !na ? dayMonth(doc.fecha_limite) : ''}</span>
      <span className="go">
        {url
          ? <a href={url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>Abrir ↗</a>
          : (perms.deliver && !na ? <button type="button" className="hint" onClick={ligar}>Ligar</button> : null)}
      </span>
      {mob && <span className={late ? 'mob late' : 'mob'}>{mob}</span>}
    </>
  )
  const rowCls = `cr-fx${isChild ? ' kid' : ''}${na ? ' na' : ''}`
  if (!hasMore) return <div className={rowCls} id={`doc-${doc.id}`}>{head}</div>

  return (
    <details className="cr-fxd" id={`doc-${doc.id}`} ref={detRef}>
      <summary className={rowCls}>{head}</summary>
      <div className="cr-fxin">
        {doc.especificacion && <p><b>Lo que pide</b><span>{doc.especificacion}</span></p>}

        {perms.deliver ? (
          <>
            <div className="cr-edrow">
              <Pick label="Estado" value={doc.estado} options={DOC_STATES} onChange={v => actions.update(doc, { estado: v })} />
              {perms.manage && (
                <>
                  <Pick label="Prioridad" value={doc.prioridad} options={PRIORITY} empty="Sin prioridad"
                        onChange={v => actions.update(doc, { prioridad: v })} />
                  <Field label="Fecha límite" type="date" value={doc.fecha_limite} onSave={v => actions.update(doc, { fecha_limite: v })} />
                </>
              )}
            </div>
            {perms.manage && !isChild && (
              <Field label="Responsables" value={doc.responsables} placeholder="Quién lo hace"
                     onSave={v => actions.update(doc, { responsables: v })} />
            )}
            <LinkField label="Liga al editable" value={doc.liga_editable} placeholder="Pega aquí la liga de Drive"
                       inputRef={linkRef} onSave={v => actions.update(doc, { liga_editable: v })} />
            <LinkField label="Liga al final" value={doc.liga_final} placeholder="PDF o versión que se entrega"
                       onSave={v => actions.update(doc, { liga_final: v })} />
            <Field label="Notas" area value={doc.notas} placeholder="Qué falta, quién lo trae"
                   onSave={v => actions.update(doc, { notas: v })} />
          </>
        ) : (
          <>
            {doc.notas && <p><b>Notas</b><span className="hand">{doc.notas}</span></p>}
            {(safeUrl(doc.liga_editable) || safeUrl(doc.liga_final)) && (
              <p>
                <b>Archivos</b>
                {safeUrl(doc.liga_editable) && <a href={safeUrl(doc.liga_editable)} target="_blank" rel="noopener noreferrer">Editable ↗</a>}
                {safeUrl(doc.liga_final) && <a href={safeUrl(doc.liga_final)} target="_blank" rel="noopener noreferrer">Final ↗</a>}
              </p>
            )}
          </>
        )}

        {doc.updated_by && doc.updated_at && (
          <p><b>Último cambio</b><span>{[dayMonth(doc.updated_at), people[doc.updated_by]].filter(Boolean).join(' · ')}</span></p>
        )}

        {kids.map(ch => <DocRow key={ch.id} doc={ch} perms={perms} actions={actions} people={people} isChild />)}

        {perms.manage && !isChild && (
          <AddLine label="+ Agregar dentro" placeholder={`Sub-documento de ${doc.codigo || doc.nombre}`}
                   onAdd={nombre => actions.add({ parent: doc, nombre })} />
        )}

        {perms.manage && (!doc.de_plantilla || isChild) && (
          <p className="cr-rm">
            {confirm
              ? <><button type="button" onClick={() => actions.remove(doc)}>Sí, quitar</button>
                  <button type="button" onClick={() => setConfirm(false)}>Cancelar</button></>
              : <button type="button" onClick={() => setConfirm(true)}>Quitar este renglón</button>}
          </p>
        )}
      </div>
    </details>
  )
}

/**
 * Carpeta de una convocatoria.
 * docs:    filas de proyecto_documentos de esa convocatoria
 * perms:   { manage, deliver }  (producción / equipo creativo)
 * actions: { update(doc, cambios), add({ parent | grupo, grupoNombre, nombre }), remove(doc) }
 */
export default function Carpeta({ docs, perms = { manage: false, deliver: false }, actions = {}, people = {} }) {
  const groups = buildGroups(docs)
  if (groups.length === 0 && !perms.manage) {
    return <p className="cr-note" style={{ margin: 0 }}>Esta carpeta todavía no tiene documentos.</p>
  }
  return (
    <div>
      {groups.map(g => {
        const k = carpetaCounts(g.docs)
        return (
          <details key={g.key}>
            <summary>
              <span className="nm">{g.key}  {g.name}</span>
              <span className="ct">{k.done} de {k.total} listos</span>
            </summary>
            <div className="cr-in">
              {g.docs.map(d => <DocRow key={d.id} doc={d} perms={perms} actions={actions} people={people} />)}
              {perms.manage && (
                <AddLine label="+ Agregar documento" placeholder={`Nuevo documento en ${g.key}`}
                         onAdd={nombre => actions.add({ grupo: g.key, grupoNombre: g.name, nombre })} />
              )}
            </div>
          </details>
        )
      })}
      {groups.length === 0 && perms.manage && (
        <AddLine label="+ Agregar documento" placeholder="Primer documento de la carpeta"
                 onAdd={nombre => actions.add({ grupo: 'A', grupoNombre: 'Documentos', nombre })} />
      )}
    </div>
  )
}
