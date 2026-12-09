/**
 * Aviso semanal por correo: a cada persona, lo que vence en sus proyectos
 * en los próximos 14 días y lo que ya venció.
 *
 * Corre los lunes por la mañana (ver vercel.json).
 *
 * ESTÁ APAGADO hasta que en Vercel existan estas dos variables:
 *   RESEND_API_KEY   clave del servicio de envío de correo (resend.com)
 *   AVISOS_FROM      remitente verificado, p. ej. "SIPROFILM <avisos@tudominio.com>"
 * Sin ellas no manda nada.
 *
 * Para ver qué mandaría sin mandar nada: /api/aviso-semanal?probar=1
 * (pide la clave CRON_SECRET en el encabezado Authorization).
 */
import { createClient } from '@supabase/supabase-js'

const SITIO = process.env.SITIO_URL || 'https://siprofilm.vercel.app'
const DIAS = 14
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

const hoyMx = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' })   // yyyy-mm-dd
function sumar(iso, dias) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + dias)).toISOString().slice(0, 10)
}
const corta = iso => `${Number(iso.slice(8, 10))} ${MES[Number(iso.slice(5, 7)) - 1]}`
const html = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }
  const secreto = process.env.CRON_SECRET
  if (!secreto || req.headers['authorization'] !== `Bearer ${secreto}`) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(500).json({ error: 'Falta configurar SUPABASE_SERVICE_ROLE_KEY en Vercel' })
  }

  const probar = req.query.probar === '1'
  const activo = !!(process.env.RESEND_API_KEY && process.env.AVISOS_FROM)
  if (!activo && !probar) {
    return res.status(200).json({ message: 'Avisos por correo apagados: faltan RESEND_API_KEY y AVISOS_FROM', enviados: 0 })
  }

  const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
  const hoy = hoyMx()
  const limite = sumar(hoy, DIAS)

  const [progRes, docRes, memRes] = await Promise.all([
    supabase.from('programs').select('id, name').eq('archivado', false),
    supabase.from('proyecto_documentos')
      .select('program_id, codigo, nombre, responsables, estado, fecha_limite, parent_id')
      .not('fecha_limite', 'is', null).lte('fecha_limite', limite)
      .not('estado', 'in', '(listo,no_aplica)'),
    supabase.from('program_members').select('program_id, user_id'),
  ])
  const fallo = progRes.error || docRes.error || memRes.error
  if (fallo) {
    console.error('aviso-semanal:', fallo)
    return res.status(500).json({ error: 'No se pudieron leer los datos' })
  }

  const proyectos = Object.fromEntries((progRes.data || []).map(p => [p.id, p]))
  const porProyecto = {}
  for (const d of docRes.data || []) {
    if (d.parent_id || !proyectos[d.program_id]) continue
    ;(porProyecto[d.program_id] = porProyecto[d.program_id] || []).push(d)
  }
  for (const lista of Object.values(porProyecto)) lista.sort((a, b) => a.fecha_limite.localeCompare(b.fecha_limite))

  const porPersona = {}
  for (const m of memRes.data || []) {
    if (!porProyecto[m.program_id]) continue
    ;(porPersona[m.user_id] = porPersona[m.user_id] || []).push(m.program_id)
  }
  const ids = Object.keys(porPersona)
  if (ids.length === 0) return res.status(200).json({ message: 'Nada vence en las próximas dos semanas', enviados: 0 })

  const { data: perfiles, error: perfErr } = await supabase
    .from('user_profiles').select('user_id, email, full_name').in('user_id', ids)
  if (perfErr) {
    console.error('aviso-semanal:', perfErr)
    return res.status(500).json({ error: 'No se pudieron leer los correos' })
  }

  const correos = []
  for (const p of perfiles || []) {
    if (!p.email) continue
    const bloquesTexto = []
    const bloquesHtml = []
    let total = 0
    for (const pid of porPersona[p.user_id]) {
      const docs = porProyecto[pid]
      total += docs.length
      const renglon = d => {
        const vencido = d.fecha_limite < hoy
        const cuando = `${vencido ? 'Venció ' : ''}${corta(d.fecha_limite)}`
        const nombre = [d.codigo, d.nombre].filter(Boolean).join(' · ')
        return { vencido, cuando, nombre, quien: d.responsables || '' }
      }
      const filas = docs.map(renglon)
      bloquesTexto.push(
        `${proyectos[pid].name}\n` +
        filas.map(f => `  ${f.cuando} — ${f.nombre}${f.quien ? ` (${f.quien})` : ''}`).join('\n') +
        `\n  ${SITIO}/programas/${pid}`)
      bloquesHtml.push(
        `<h3 style="font:500 13px Menlo,Consolas,monospace;letter-spacing:.12em;text-transform:uppercase;color:#1b2bd0;margin:26px 0 8px">${html(proyectos[pid].name)}</h3>` +
        `<table cellpadding="0" cellspacing="0" style="font:13px Menlo,Consolas,monospace;color:#1b2bd0;border-collapse:collapse">` +
        filas.map(f =>
          `<tr><td style="padding:3px 16px 3px 0;white-space:nowrap;color:${f.vencido ? '#d02a1b' : '#1b2bd0'}">${html(f.cuando)}</td>` +
          `<td style="padding:3px 0">${html(f.nombre)}${f.quien ? ` <span style="color:#8b8982">· ${html(f.quien)}</span>` : ''}</td></tr>`).join('') +
        `</table><p style="font:11px Menlo,Consolas,monospace;margin:8px 0 0"><a href="${SITIO}/programas/${pid}" style="color:#1b2bd0">Abrir el proyecto</a></p>`)
    }
    const saludo = p.full_name ? `Hola, ${p.full_name.split(' ')[0]}:` : 'Hola:'
    correos.push({
      to: p.email,
      subject: `SIPROFILM · ${total} ${total === 1 ? 'entrega' : 'entregas'} en las próximas dos semanas`,
      text: `${saludo}\n\nEsto vence en tus proyectos de aquí al ${corta(limite)}.\n\n${bloquesTexto.join('\n\n')}\n\nSIPROFILM`,
      html: `<div style="background:#efeee8;padding:28px 24px"><p style="font:13px Menlo,Consolas,monospace;color:#141414;margin:0">${html(saludo)}</p>` +
            `<p style="font:13px Menlo,Consolas,monospace;color:#141414;margin:10px 0 0">Esto vence en tus proyectos de aquí al ${corta(limite)}.</p>` +
            `${bloquesHtml.join('')}<p style="font:10px Menlo,Consolas,monospace;letter-spacing:.14em;color:#8b8982;margin:34px 0 0">SIPROFILM</p></div>`,
    })
  }

  if (probar) {
    return res.status(200).json({ activo, correos: correos.map(c => ({ to: c.to, subject: c.subject, text: c.text })) })
  }

  let enviados = 0
  const errores = []
  for (const c of correos) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.AVISOS_FROM, to: [c.to], subject: c.subject, text: c.text, html: c.html }),
      })
      if (r.ok) enviados++
      else errores.push({ to: c.to, status: r.status })
    } catch (e) {
      errores.push({ to: c.to, error: String(e?.message || e) })
    }
  }
  return res.status(errores.length ? 207 : 200).json({ enviados, errores })
}
