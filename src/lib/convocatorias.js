import { supabase } from './supabase'
import { todayIso } from './project'

/* Catálogo de modalidades (FOCINE, EFICINE), sus ediciones y cuáles ya tienen plantilla de documentos */
export async function loadCatalog() {
  const [m, e, p] = await Promise.all([
    supabase.from('convocatoria_modalidades').select('*').eq('activa', true).order('orden'),
    supabase.from('convocatoria_ediciones').select('*').order('anio', { ascending: true }),
    supabase.from('plantilla_documentos').select('modalidad_id'),
  ])
  const conPlantilla = new Set((p.data || []).map(r => r.modalidad_id))
  return {
    modalidades: (m.data || []).map(x => ({ ...x, tienePlantilla: conPlantilla.has(x.id) })),
    ediciones: e.data || [],
    error: m.error || e.error || null,
  }
}

/* Modalidades de un programa que caben con el formato y género del proyecto. Primero la principal. */
export function modalidadesPara(catalog, programa, formato, genero) {
  const fits = m =>
    (m.formatos.length === 0 || !formato || m.formatos.includes(formato)) &&
    (m.generos.length === 0 || !genero || m.generos.includes(genero))
  return catalog.modalidades
    .filter(m => m.programa === programa && fits(m))
    .sort((a, b) => Number(b.es_principal) - Number(a.es_principal) || a.orden - b.orden)
}

/* Ediciones vigentes de una modalidad: las que no han cerrado o aún no tienen fecha */
export function edicionesPara(catalog, modalidadId) {
  const hoy = todayIso()
  return catalog.ediciones.filter(e => e.modalidad_id === modalidadId && (!e.cierre || e.cierre >= hoy))
}

export function restarDias(isoDate, dias) {
  if (!isoDate || dias === null || dias === undefined) return null
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d) - dias * 86400000)
  return t.toISOString().slice(0, 10)
}

export function nombreConvocatoria(modalidad, periodo) {
  const base = modalidad.programa === 'FOCINE' ? `FOCINE · ${modalidad.nombre}` : modalidad.nombre
  return periodo ? `${base} · ${periodo}` : base
}

/**
 * Crea la convocatoria principal de un proyecto y su carpeta desde la plantilla.
 * cfg: { modalidad, anio, periodo, cierre, cierreSupuesto, personaTipo, rodajeInconcluso }
 */
export async function crearCarpeta({ programId, userId, cfg }) {
  const { modalidad } = cfg
  const { data: conv, error } = await supabase
    .from('proyecto_convocatorias')
    .insert({
      program_id: programId,
      nivel: 'principal',
      modalidad_id: modalidad.id,
      nombre: nombreConvocatoria(modalidad, cfg.periodo),
      anio: cfg.anio || null,
      cierre: cfg.cierre || null,
      cierre_supuesto: !!cfg.cierreSupuesto,
      persona_tipo: cfg.personaTipo || null,
      created_by: userId || null,
    })
    .select()
    .single()
  if (error) return { error }

  const { data: plantilla, error: pErr } = await supabase
    .from('plantilla_documentos')
    .select('*')
    .eq('modalidad_id', modalidad.id)
    .order('orden')
  if (pErr) return { error: pErr, convocatoria: conv }

  const filas = (plantilla || [])
    .filter(d => !d.aplica_si || d.aplica_si === 'rodaje_inconcluso' || d.aplica_si === `persona_${cfg.personaTipo}`)
    .map(d => {
      // Lo que solo aplica "en su caso" nace como No aplica; se activa a mano si hace falta.
      const noAplica =
        (d.aplica_si === 'rodaje_inconcluso' && !cfg.rodajeInconcluso) ||
        /^solo en su caso/i.test(d.especificacion || '')
      return {
        program_id: programId,
        convocatoria_id: conv.id,
        grupo: d.grupo,
        grupo_nombre: d.grupo_nombre,
        codigo: d.codigo,
        nombre: d.nombre,
        especificacion: d.especificacion,
        responsables: d.responsable_sugerido,
        estado: noAplica ? 'no_aplica' : 'pendiente',
        fecha_limite: restarDias(cfg.cierre, d.dias_antes_cierre),
        de_plantilla: true,
        orden: d.orden,
      }
    })

  let documentos = []
  if (filas.length > 0) {
    const { data, error: dErr } = await supabase.from('proyecto_documentos').insert(filas).select()
    if (dErr) return { error: dErr, convocatoria: conv }
    documentos = data || []
  }
  return { error: null, convocatoria: conv, documentos }
}
