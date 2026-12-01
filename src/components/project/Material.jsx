import { useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { safeUrl } from '../../lib/project'

const BUCKET = 'proyectos'
const MAX_MB = 20

function limpio(nombre) {
  return nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-80)
}

/* Material del proyecto: ligas (Drive, Vimeo, lo que sea) y PDFs.
   Los PDFs viven en el mismo espacio privado que la foto. */
export default function Material({ program, canManage, onUpdate, children }) {
  const input = useRef(null)
  const [modo, setModo] = useState('')          // '', 'liga'
  const [titulo, setTitulo] = useState('')
  const [url, setUrl] = useState('')
  const [estado, setEstado] = useState('')      // '', 'subiendo', mensaje
  const [quitar, setQuitar] = useState('')
  const disponible = Array.isArray(program.materiales)   // existe la columna (SQL 017)
  const items = disponible ? program.materiales : []
  const subiendo = estado === 'subiendo'

  function cerrar() { setModo(''); setTitulo(''); setUrl(''); setEstado('') }

  function guardarLiga(e) {
    e.preventDefault()
    const t = titulo.trim(), u = url.trim()
    if (!t) return setEstado('Falta el título.')
    if (!safeUrl(u)) return setEstado('La liga debe empezar con https://')
    onUpdate({ materiales: [...items, { id: `${Date.now()}`, titulo: t, url: u }] })
    cerrar()
  }

  async function subirPdf(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.type !== 'application/pdf') return setEstado('Tiene que ser un PDF.')
    if (file.size > MAX_MB * 1024 * 1024) return setEstado(`El PDF pesa más de ${MAX_MB} MB. Mejor sube la liga de Drive.`)
    setEstado('subiendo')
    const path = `${program.id}/material/${Date.now()}-${limpio(file.name)}`
    const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: 'application/pdf' })
    if (up.error) {
      console.error('Material:', up.error)
      return setEstado('No se pudo subir el PDF. Intenta de nuevo.')
    }
    onUpdate({ materiales: [...items, { id: `${Date.now()}`, titulo: file.name.replace(/\.pdf$/i, ''), path }] })
    setEstado('')
  }

  // Los PDFs son privados: se pide un permiso temporal al momento de abrirlos.
  async function abrirPdf(item) {
    const w = window.open('', '_blank')
    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(item.path, 60 * 10)
    if (data?.signedUrl && w) w.location = data.signedUrl
    else { w?.close(); setEstado('No se pudo abrir el PDF.') }
  }

  function quitarItem(item) {
    if (quitar !== item.id) return setQuitar(item.id)
    setQuitar('')
    if (item.path) supabase.storage.from(BUCKET).remove([item.path])
    onUpdate({ materiales: items.filter(x => x.id !== item.id) })
  }

  return (
    <div>
      {children}
      {items.map(item => (
        <div className="cr-ap cr-mat" key={item.id}>
          <span className="n">{item.titulo}<small>{item.path ? 'PDF' : 'Liga'}</small></span>
          <span className="go">
            {item.path
              ? <a className="open" href="#abrir" onClick={e => { e.preventDefault(); abrirPdf(item) }}>Abrir ↗</a>
              : <a className="open" href={safeUrl(item.url)} target="_blank" rel="noopener noreferrer">Abrir ↗</a>}
            {canManage && (
              <button type="button" onClick={() => quitarItem(item)} onBlur={() => setQuitar('')}>
                {quitar === item.id ? '¿Segura? Quitar' : 'Quitar'}
              </button>
            )}
          </span>
        </div>
      ))}
      {items.length === 0 && !children && <p className="cr-note" style={{ margin: 0 }}>Todavía no hay ligas ni materiales registrados.</p>}

      {canManage && disponible && modo === '' && (
        <div className="cr-add cr-matadd">
          <button type="button" onClick={() => { setEstado(''); setModo('liga') }}>+ Agregar liga</button>
          <button type="button" disabled={subiendo} onClick={() => { setEstado(''); input.current?.click() }}>
            {subiendo ? 'Subiendo…' : '+ Subir PDF'}
          </button>
          <input ref={input} type="file" accept="application/pdf" hidden onChange={subirPdf} />
        </div>
      )}
      {modo === 'liga' && (
        <form className="cr-apnew" onSubmit={guardarLiga}>
          <input type="text" value={titulo} placeholder="Título (ej. Teaser, Carpeta de producción)" aria-label="Título" autoFocus
                 onChange={e => setTitulo(e.target.value)} />
          <input type="url" value={url} placeholder="Pega aquí la liga" aria-label="Liga"
                 onChange={e => setUrl(e.target.value)} />
          <span className="cr-add" style={{ margin: 0 }}>
            <button type="submit">Guardar</button>
            <button type="button" onClick={cerrar}>Cancelar</button>
          </span>
        </form>
      )}
      {estado && !subiendo && <p className="cr-err" role="alert" style={{ marginTop: 10 }}>{estado}</p>}
    </div>
  )
}
