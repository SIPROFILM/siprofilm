import { supabase } from './supabase'

/* Los proyectos creados antes de esta fecha se muestran en "Archivo".
   Es un corte provisional: cuando exista una columna para archivar, se cambia aquí. */
export const ARCHIVE_BEFORE = '2026-11-01'

export function isArchived(program) {
  // Desde el archivo 012 cada proyecto trae su marca; la fecha queda como respaldo.
  if (typeof program.archivado === 'boolean') return program.archivado
  return !!program.created_at && program.created_at.slice(0, 10) < ARCHIVE_BEFORE
}

export const DOC_STATUS = {
  pending:     'Sin empezar',
  in_progress: 'En proceso',
  delivered:   'Entregado',
  blocked:     'Bloqueado',
}

export const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const MES_CORTO = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic']

export function iso(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

export function todayIso() {
  const n = new Date()
  return iso(n.getFullYear(), n.getMonth(), n.getDate())
}

/* "2027-01-29" → "29/01/27" */
export function shortDate(k) {
  if (!k) return ''
  const [y, m, d] = k.slice(0, 10).split('-')
  return `${d}/${m}/${y.slice(2)}`
}

/* "2027-01-08" → "8 ene" */
export function dayMonth(k) {
  if (!k) return ''
  const [, m, d] = k.slice(0, 10).split('-')
  return `${Number(d)} ${MES_CORTO[Number(m) - 1]}`
}

/* Días naturales de hoy a la fecha (negativo si ya pasó) */
export function daysUntil(k) {
  if (!k) return null
  const [y, m, d] = k.slice(0, 10).split('-').map(Number)
  const n = new Date()
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 86400000)
}

/* La fecha en que una actividad "vence": su deadline si lo tiene; si no, su fecha de fin */
export function dueDate(activity) {
  const k = activity.deadline || activity.end_date
  return k ? k.slice(0, 10) : null
}

/* Código corto del proyecto a partir del nombre: "Green Gold" → "GG" */
export function projectCode(name = '') {
  const words = name.trim().split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w))
  if (words.length === 0) return ''
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return words.slice(0, 3).map(w => w[0]).join('').toUpperCase()
}

export function safeUrl(u) {
  return typeof u === 'string' && /^https?:\/\//i.test(u.trim()) ? u.trim() : null
}

/* Cambia el estado de una actividad, lo anota en el historial y avisa a Slack.
   Misma lógica que la pantalla de gestión. */
export async function changeActivityStatus({ activity, newStatus, program }) {
  const { error } = await supabase.from('activities').update({ status: newStatus }).eq('id', activity.id)
  if (error) return { error }
  await supabase.from('activity_log').insert([{
    activity_id:   activity.id,
    field_changed: 'status',
    old_value:     activity.status ?? '',
    new_value:     newStatus,
  }])
  import('./slack').then(({ notifyStatusChange, notifyBlocked }) => {
    const channelId = program.slack_channel_id
    notifyStatusChange({
      channelId,
      programName: program.name,
      activityName: activity.name ?? '',
      oldStatus: activity.status ?? '',
      newStatus,
      responsible: activity.responsible?.name,
    })
    if (newStatus === 'blocked') {
      notifyBlocked({
        channelId,
        programName: program.name,
        activityName: activity.name ?? '',
        responsible: activity.responsible?.name,
      })
    }
  }).catch(() => {})
  return { error: null }
}
