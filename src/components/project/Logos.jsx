import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'

const BUCKET = 'proyectos'
const MAX = 4
const TINTA = [27, 43, 208]   // el azul de la página
const ALTO = 240              // alto en px del archivo guardado (se muestra mucho más chico)

/* Convierte cualquier logo a "tinta azul": conserva la forma y tira el color.
   - Si el archivo trae fondo transparente, usa esa transparencia.
   - Si trae fondo liso (blanco, negro, lo que sea), toma el color de las esquinas
     como fondo y deja en azul todo lo que se distingue de él. */
async function aTinta(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((ok, mal) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => mal(new Error('imagen'))
      i.src = url
    })
    const escala = Math.min(1, ALTO / img.height, 900 / img.width)
    const w = Math.max(1, Math.round(img.width * escala)), h = Math.max(1, Math.round(img.height * escala))
    const canvas = document.createElement('canvas')
    canvas.width = w; canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0, w, h)
    const data = ctx.getImageData(0, 0, w, h)
    const px = data.data

    let transparentes = 0
    for (let i = 3; i < px.length; i += 4) if (px[i] < 250) transparentes++
    const conTransparencia = transparentes > px.length / 4 * 0.02

    const esquina = (x, y) => { const i = (y * w + x) * 4; return [px[i], px[i + 1], px[i + 2]] }
    const esquinas = [esquina(0, 0), esquina(w - 1, 0), esquina(0, h - 1), esquina(w - 1, h - 1)]
    const fondo = [0, 1, 2].map(c => esquinas.reduce((s, e) => s + e[c], 0) / 4)

    for (let i = 0; i < px.length; i += 4) {
      let a
      if (conTransparencia) a = px[i + 3]
      else {
        const d = Math.hypot(px[i] - fondo[0], px[i + 1] - fondo[1], px[i + 2] - fondo[2])
        a = Math.max(0, Math.min(255, (d - 18) * 2.4))
      }
      px[i] = TINTA[0]; px[i + 1] = TINTA[1]; px[i + 2] = TINTA[2]; px[i + 3] = a
    }
    ctx.putImageData(data, 0, 0)
    return await new Promise((ok, mal) => canvas.toBlob(b => (b ? ok(b) : mal(new Error('imagen'))), 'image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}

/* Logos de las casas productoras: hasta cuatro, siempre en tinta azul. */
export default function Logos({ program, canManage, onUpdate }) {
  const input = useRef(null)
  const [urls, setUrls] = useState({})
  const [estado, setEstado] = useState('')
  const [quitar, setQuitar] = useState('')
  const disponible = Array.isArray(program.logos)   // existe la columna (SQL 017)
  const logos = disponible ? program.logos : []
  const clave = logos.map(l => l.path).join('|')

  useEffect(() => {
    let vivo = true
    if (!logos.length) { setUrls({}); return }
    supabase.storage.from(BUCKET).createSignedUrls(logos.map(l => l.path), 60 * 60 * 6)
      .then(({ data }) => {
        if (!vivo || !data) return
        setUrls(Object.fromEntries(data.filter(d => d.signedUrl).map(d => [d.path, d.signedUrl])))
      })
    return () => { vivo = false }
  }, [clave])

  async function subir(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return setEstado('Tiene que ser una imagen (PNG o JPG).')
    setEstado('subiendo')
    try {
      const blob = await aTinta(file)
      const path = `${program.id}/logos/${Date.now()}.png`
      const up = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/png' })
      if (up.error) throw up.error
      onUpdate({ logos: [...logos, { id: `${Date.now()}`, path }] })
      setEstado('')
    } catch (err) {
      console.error('Logo:', err)
      setEstado('No se pudo subir el logo. Intenta de nuevo.')
    }
  }

  function quitarLogo(l) {
    if (quitar !== l.id) return setQuitar(l.id)
    setQuitar('')
    supabase.storage.from(BUCKET).remove([l.path])
    onUpdate({ logos: logos.filter(x => x.id !== l.id) })
  }

  if (!disponible || (!logos.length && !canManage)) return null
  const subiendo = estado === 'subiendo'
  return (
    <div className="cr-logos">
      {logos.map(l => (
        <span className="lg" key={l.id}>
          {urls[l.path] ? <img src={urls[l.path]} alt="Logo de casa productora" /> : <i />}
          {canManage && (
            <button type="button" onClick={() => quitarLogo(l)} onBlur={() => setQuitar('')}>
              {quitar === l.id ? '¿Quitar?' : '×'}
            </button>
          )}
        </span>
      ))}
      {canManage && logos.length < MAX && (
        <button type="button" className="cr-linkbtn" disabled={subiendo} onClick={() => input.current?.click()}>
          {subiendo ? 'Subiendo…' : '+ Logo'}
        </button>
      )}
      {canManage && <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={subir} />}
      {estado && !subiendo && <span className="cr-err">{estado}</span>}
    </div>
  )
}
