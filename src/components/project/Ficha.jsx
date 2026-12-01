import { useState } from 'react'
import Row from '../ui/Row'

/* Renglones que ya tienen su lugar en la base de datos. */
const CAMPOS = [
  { k: 'director',             l: 'Dirección' },
  { k: 'producer',             l: 'Producción' },
  { k: 'writers',              l: 'Guion' },
  { k: 'confirmed_talent',     l: 'Talento' },
  { k: 'genre',                l: 'Tono' },
  { k: 'distribution_channel', l: 'Distribución' },
  { k: 'logline',              l: 'Logline',   largo: true },
  { k: 'synopsis',             l: 'Sinopsis',  largo: true },
  { k: 'whats_needed',         l: 'Qué falta', largo: true },
  { k: 'status_note',          l: 'Estado',    largo: true },
]
/* Créditos sugeridos que se guardan como renglones libres. */
const SUGERIDOS = ['Producción ejecutiva', 'Coproducción', 'Fotografía', 'Edición', 'Sonido', 'Música', 'Diseño de producción', 'Investigación']
const OTRO = '__otro__'

function Editable({ label, value, largo, canEdit, onSave }) {
  const [editing, setEditing] = useState(false)
  const [v, setV] = useState(value || '')
  function commit() {
    setEditing(false)
    const next = v.trim()
    if (next !== (value || '')) onSave(next || null)
  }
  if (editing) {
    const props = {
      value: v, autoFocus: true, 'aria-label': label,
      onChange: e => setV(e.target.value), onBlur: commit,
      onKeyDown: e => {
        if (e.key === 'Escape') { setV(value || ''); setEditing(false) }
        if (e.key === 'Enter' && !largo) { e.preventDefault(); commit() }
      },
    }
    return (
      <div className="cr-row cr-fi">
        <div className="cr-l">{label}</div>
        <div className="cr-v plain">{largo ? <textarea rows={3} {...props} /> : <input type="text" {...props} />}</div>
      </div>
    )
  }
  return (
    <div className="cr-row cr-fi">
      <div className="cr-l">{label}</div>
      <div className={largo ? 'cr-v plain' : 'cr-v'}>
        {value}
        {canEdit && <button type="button" className="cr-linkbtn" onClick={() => { setV(value || ''); setEditing(true) }}>Editar</button>}
      </div>
    </div>
  )
}

function Agregar({ opciones, permiteLibres, onAdd }) {
  const [open, setOpen] = useState(false)
  const [cual, setCual] = useState('')
  const [nombre, setNombre] = useState('')
  const [valor, setValor] = useState('')
  const [err, setErr] = useState('')
  function cerrar() { setOpen(false); setCual(''); setNombre(''); setValor(''); setErr('') }
  function guardar(e) {
    e.preventDefault()
    const label = cual === OTRO ? nombre.trim() : cual
    if (!label) return setErr('Elige qué quieres agregar.')
    if (!valor.trim()) return setErr('Falta escribir el contenido.')
    onAdd(label, valor.trim())
    cerrar()
  }
  if (!open) {
    return <div className="cr-add cr-fiadd"><button type="button" onClick={() => setOpen(true)}>+ Agregar a la ficha</button></div>
  }
  return (
    <form className="cr-finew" onSubmit={guardar}>
      <select value={cual} onChange={e => { setCual(e.target.value); setErr('') }} aria-label="Qué agregar" autoFocus>
        <option value="">Qué agregar…</option>
        {opciones.map(o => <option key={o} value={o}>{o}</option>)}
        {permiteLibres && <option value={OTRO}>Otro…</option>}
      </select>
      {cual === OTRO && (
        <input type="text" value={nombre} placeholder="Nombre del renglón (ej. Asesoría)" aria-label="Nombre del renglón"
               onChange={e => setNombre(e.target.value)} />
      )}
      <input type="text" value={valor} placeholder="Quién o qué" aria-label="Contenido"
             onChange={e => { setValor(e.target.value); setErr('') }} />
      <span className="acts">
        <button type="submit">Guardar</button>
        <button type="button" onClick={cerrar}>Cancelar</button>
      </span>
      {err && <p className="cr-err" role="alert">{err}</p>}
    </form>
  )
}

/* Ficha completa: créditos y textos del proyecto. Quien administra puede editar y agregar renglones. */
export default function Ficha({ program, fijos, canManage, onUpdate }) {
  const permiteLibres = Array.isArray(program.ficha_extra)   // existe la columna (SQL 017)
  const extra = permiteLibres ? program.ficha_extra : []
  const llenos = CAMPOS.filter(c => program[c.k])
  const vacios = CAMPOS.filter(c => !program[c.k])
  const libresUsados = new Set(extra.map(x => x.label.toLowerCase()))
  const opciones = [
    ...vacios.map(c => c.l),
    ...(permiteLibres ? SUGERIDOS.filter(s => !libresUsados.has(s.toLowerCase())) : []),
  ]

  function add(label, value) {
    const campo = CAMPOS.find(c => c.l.toLowerCase() === label.toLowerCase())
    if (campo && !program[campo.k]) return onUpdate({ [campo.k]: value })
    onUpdate({ ficha_extra: [...extra, { id: `${Date.now()}`, label, value }] })
  }
  function saveExtra(id, value) {
    onUpdate({ ficha_extra: value ? extra.map(x => (x.id === id ? { ...x, value } : x)) : extra.filter(x => x.id !== id) })
  }

  const creditos = llenos.filter(c => !c.largo)
  const textos = llenos.filter(c => c.largo)
  return (
    <div className="cr-block">
      {creditos.map(c => (
        <Editable key={c.k} label={c.l} value={program[c.k]} canEdit={canManage} onSave={v => onUpdate({ [c.k]: v })} />
      ))}
      {extra.map(x => (
        <Editable key={x.id} label={x.label} value={x.value} canEdit={canManage} onSave={v => saveExtra(x.id, v)} />
      ))}
      {fijos.map(f => <Row key={f.label} label={f.label}>{f.value}</Row>)}
      {textos.map(c => (
        <Editable key={c.k} label={c.l} value={program[c.k]} largo canEdit={canManage} onSave={v => onUpdate({ [c.k]: v })} />
      ))}
      {canManage && <Agregar opciones={opciones} permiteLibres={permiteLibres} onAdd={add} />}
    </div>
  )
}
