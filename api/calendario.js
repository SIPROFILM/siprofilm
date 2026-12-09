/**
 * Calendario del proyecto en formato .ics, para suscribirse desde
 * Google Calendar, Apple Calendar u Outlook.
 *
 *   /api/calendario?p=<id del proyecto>&t=<cal_token del proyecto>
 *
 * No pide sesión (los calendarios no pueden iniciarla): la protege la clave
 * `t`, que es propia de cada proyecto y solo la ve su equipo dentro de la app.
 * Trae las fechas límite de los documentos de carpeta, los cierres de
 * convocatoria y las aplicaciones.
 */
import { createClient } from '@supabase/supabase-js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SITIO = process.env.SITIO_URL || 'https://siprofilm.vercel.app'

const ESTADO = { pendiente: 'Sin empezar', proceso: 'En proceso', revision: 'En revisión', listo: 'Listo' }

function esc(t) {
  return String(t ?? '')
    .replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

// Cada renglón de un .ics mide máximo 75 bytes; lo que sobra sigue en otro renglón que empieza con espacio.
function fold(line) {
  const out = []
  let cur = ''
  let bytes = 0
  for (const ch of line) {
    const b = Buffer.byteLength(ch, 'utf8')
    if (bytes + b > 73) { out.push(cur); cur = ' '; bytes = 1 }
    cur += ch
    bytes += b
  }
  out.push(cur)
  return out.join('\r\n')
}

const ymd = iso => iso.slice(0, 10).replace(/-/g, '')
function diaSiguiente(iso) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10).replace(/-/g, '')
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ error: 'Method not allowed' })
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(500).json({ error: 'Falta configurar SUPABASE_SERVICE_ROLE_KEY en Vercel' })
  }

  const p = String(req.query.p || '')
  const t = String(req.query.t || '')
  if (!UUID.test(p) || !UUID.test(t)) return res.status(404).send('No encontrado')

  const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

  const { data: program, error } = await supabase
    .from('programs').select('id, name').eq('id', p).eq('cal_token', t).maybeSingle()
  if (error) {
    console.error('calendario:', error)
    return res.status(500).send('No se pudo leer el proyecto')
  }
  if (!program) return res.status(404).send('No encontrado')

  const [docsRes, convRes] = await Promise.all([
    supabase.from('proyecto_documentos')
      .select('id, codigo, nombre, responsables, estado, fecha_limite, parent_id')
      .eq('program_id', p).not('fecha_limite', 'is', null).neq('estado', 'no_aplica'),
    supabase.from('proyecto_convocatorias')
      .select('id, nivel, nombre, cierre, cierre_supuesto')
      .eq('program_id', p).not('cierre', 'is', null),
  ])

  const liga = `${SITIO}/programas/${program.id}`
  const sello = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  const eventos = []
  const evento = (uid, fecha, titulo, descripcion) => {
    eventos.push(
      'BEGIN:VEVENT',
      `UID:${uid}@siprofilm`,
      `DTSTAMP:${sello}`,
      `DTSTART;VALUE=DATE:${ymd(fecha)}`,
      `DTEND;VALUE=DATE:${diaSiguiente(fecha)}`,
      `SUMMARY:${esc(titulo)}`,
      `DESCRIPTION:${esc(descripcion)}`,
      `URL:${liga}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    )
  }

  for (const d of docsRes.data || []) {
    const nombre = [d.codigo, d.nombre].filter(Boolean).join(' · ')
    evento(
      `doc-${d.id}`, d.fecha_limite,
      `${d.estado === 'listo' ? '✓ ' : ''}${program.name}: ${nombre}`,
      [d.responsables ? `Responsable: ${d.responsables}` : null, `Estado: ${ESTADO[d.estado] || d.estado}`, liga].filter(Boolean).join('\n'),
    )
  }
  for (const c of convRes.data || []) {
    const esCierre = c.nivel === 'principal'
    evento(
      `conv-${c.id}`, c.cierre,
      `${program.name}: ${esCierre ? 'CIERRE ' : ''}${c.nombre}`,
      [esCierre ? (c.cierre_supuesto ? 'Fecha supuesta: la convocatoria aún no se publica.' : 'Fecha límite de registro.') : 'Aplicación', liga].join('\n'),
    )
  }

  const lineas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SIPROFILM//Calendario de proyecto//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(`SIPROFILM · ${program.name}`)}`,
    'X-WR-TIMEZONE:America/Mexico_City',
    'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
    'X-PUBLISHED-TTL:PT6H',
    ...eventos,
    'END:VCALENDAR',
  ]

  res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
  res.setHeader('Content-Disposition', 'inline; filename="siprofilm.ics"')
  res.setHeader('Cache-Control', 'public, max-age=900')
  return res.status(200).send(lineas.map(fold).join('\r\n') + '\r\n')
}
