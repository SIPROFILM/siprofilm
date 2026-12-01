import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'

const BUCKET = 'proyectos'
const MAX_LADO = 1800

/* Reduce la imagen antes de subirla: una foto de teléfono pesa 5–10 MB y aquí basta con ~400 KB. */
async function reducir(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((ok, mal) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => mal(new Error('imagen'))
      i.src = url
    })
    const escala = Math.min(1, MAX_LADO / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * escala)
    canvas.height = Math.round(img.height * escala)
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise((ok, mal) =>
      canvas.toBlob(b => (b ? ok(b) : mal(new Error('imagen'))), 'image/jpeg', 0.85))
  } finally {
    URL.revokeObjectURL(url)
  }
}

/* Foto del proyecto. Vive en un espacio privado: solo la ve quien puede ver el proyecto. */
export default function Foto({ program, canManage, onChange }) {
  const input = useRef(null)
  const [src, setSrc] = useState('')
  const [estado, setEstado] = useState('')   // '', 'subiendo', mensaje de error
  const [confirmar, setConfirmar] = useState(false)
  const path = program.foto_path || ''

  useEffect(() => {
    let vivo = true
    setSrc('')
    if (!path) return
    supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 6)
      .then(({ data }) => { if (vivo && data?.signedUrl) setSrc(data.signedUrl) })
    return () => { vivo = false }
  }, [path])

  async function subir(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return setEstado('Tiene que ser una imagen (JPG o PNG).')
    setEstado('subiendo')
    try {
      const blob = await reducir(file)
      const nuevo = `${program.id}/foto-${Date.now()}.jpg`
      const up = await supabase.storage.from(BUCKET).upload(nuevo, blob, { contentType: 'image/jpeg' })
      if (up.error) throw up.error
      const { error } = await supabase.from('programs').update({ foto_path: nuevo }).eq('id', program.id)
      if (error) throw error
      if (path) supabase.storage.from(BUCKET).remove([path])
      onChange(nuevo)
      setEstado('')
    } catch (err) {
      console.error('Foto del proyecto:', err)
      setEstado('No se pudo subir la foto. Intenta de nuevo.')
    }
  }

  async function quitar() {
    if (!confirmar) return setConfirmar(true)
    setConfirmar(false)
    const { error } = await supabase.from('programs').update({ foto_path: null }).eq('id', program.id)
    if (error) return setEstado('No se pudo quitar la foto.')
    supabase.storage.from(BUCKET).remove([path])
    onChange(null)
  }

  const subiendo = estado === 'subiendo'
  return (
    <div>
      <div className={`cr-photo${src ? ' has' : ''}`}>
        {src ? <img src={src} alt={`Foto de ${program.name}`} /> : (
          canManage
            ? <button type="button" className="cr-linkbtn" disabled={subiendo} onClick={() => input.current?.click()}>
                {subiendo ? 'Subiendo…' : path ? 'Cargando…' : '+ Subir foto'}
              </button>
            : (path ? 'Cargando…' : 'Sin foto todavía')
        )}
      </div>
      {canManage && (
        <div className="cr-photoact">
          {src && (
            <>
              <button type="button" className="cr-linkbtn" disabled={subiendo} onClick={() => input.current?.click()}>
                {subiendo ? 'Subiendo…' : 'Cambiar foto'}
              </button>
              <button type="button" className="cr-linkbtn" onClick={quitar} onBlur={() => setConfirmar(false)}>
                {confirmar ? '¿Segura? Quitar' : 'Quitar'}
              </button>
            </>
          )}
          {estado && !subiendo && <span className="cr-err">{estado}</span>}
          <input ref={input} type="file" accept="image/*" hidden onChange={subir} />
        </div>
      )}
    </div>
  )
}
