import { useMemo } from 'react'
import Choice from '../ui/Choice'
import { edicionesPara, modalidadesPara } from '../../lib/convocatorias'
import { shortDate } from '../../lib/project'

/**
 * Campos para configurar UNA convocatoria principal (FOCINE o EFICINE).
 * value: { modalidadId, edicionId, cierre, personaTipo, rodajeInconcluso }
 * Devuelve por onChange el mismo objeto actualizado.
 */
/* Resuelve lo elegido aplicando las propuestas por defecto: la modalidad principal,
   su edición vigente y el cierre de esa edición. Lo usan el formulario y toCarpetaConfig. */
export function resolveConvocatoria(catalog, programa, formato, genero, value = {}) {
  const lista = modalidadesPara(catalog, programa, formato, genero)
  const modalidad = lista.find(m => m.id === value.modalidadId) || lista[0] || null
  const ediciones = modalidad ? edicionesPara(catalog, modalidad.id) : []
  const edicion = ediciones.find(e => e.id === value.edicionId) || ediciones[0] || null
  const cierre = value.cierre !== undefined ? value.cierre : (edicion?.cierre || '')
  return { lista, modalidad, ediciones, edicion, cierre }
}

export default function ConvocatoriaFields({ programa, formato, genero, catalog, value, onChange }) {
  const { lista, modalidad, ediciones, edicion, cierre } = useMemo(
    () => resolveConvocatoria(catalog, programa, formato, genero, value),
    [catalog, programa, formato, genero, value])
  const set = patch => onChange({ ...value, ...patch })

  if (lista.length === 0) {
    return <p className="cr-note" style={{ margin: 0 }}>{programa} no tiene modalidad para este tipo de proyecto.</p>
  }

  return (
    <div className="cr-block" style={{ gap: 14 }}>
      <label className="cr-ctl">
        <span>Modalidad</span>
        <select value={modalidad?.id || ''} onChange={e => onChange({ ...value, modalidadId: e.target.value, edicionId: undefined, cierre: undefined })}>
          {lista.map(m => (
            <option key={m.id} value={m.id}>
              {m.nombre}{m.es_principal ? '' : ` — ${m.condicion}`}
            </option>
          ))}
        </select>
      </label>

      {ediciones.length > 1 && (
        <label className="cr-ctl">
          <span>Periodo</span>
          <select value={edicion?.id || ''} onChange={e => onChange({ ...value, edicionId: e.target.value, cierre: undefined })}>
            {ediciones.map(e => <option key={e.id} value={e.id}>{e.anio} · {e.periodo || 'única'}</option>)}
          </select>
        </label>
      )}

      <label className="cr-ctl">
        <span>Cierre</span>
        <input type="date" value={cierre || ''} onChange={e => set({ cierre: e.target.value })} />
        {edicion?.cierre_supuesto && (
          <small>
            {edicion.cierre ? `Fecha supuesta (${shortDate(edicion.cierre)}): la convocatoria ${edicion.anio} aún no se publica.`
                            : `La convocatoria ${edicion.anio} aún no publica fechas. Puedes dejarlo vacío.`}
          </small>
        )}
      </label>

      {programa === 'FOCINE' && (
        <>
          <div className="cr-ctl">
            <span>Quién presenta</span>
            <Choice
              name={`persona-${programa}`}
              value={value.personaTipo || 'moral'}
              onChange={v => set({ personaTipo: v })}
              options={[{ value: 'moral', label: 'Empresa' }, { value: 'fisica', label: 'Persona física' }]}
            />
          </div>
          <div className="cr-ctl">
            <span>Rodaje</span>
            <Choice
              name={`rodaje-${programa}`}
              value={value.rodajeInconcluso ? 'si' : 'no'}
              onChange={v => set({ rodajeInconcluso: v === 'si' })}
              options={[{ value: 'no', label: 'Por iniciar' }, { value: 'si', label: 'Ya empezó' }]}
            />
          </div>
        </>
      )}

      {modalidad && !modalidad.tienePlantilla && (
        <p className="cr-note" style={{ margin: 0 }}>
          Esta modalidad aún no tiene plantilla de documentos: la carpeta se crea vacía y se llena a mano.
        </p>
      )}
    </div>
  )
}

/* Convierte lo elegido en el formulario en la configuración que usa crearCarpeta() */
export function toCarpetaConfig(catalog, programa, formato, genero, value) {
  const { modalidad, edicion, cierre } = resolveConvocatoria(catalog, programa, formato, genero, value)
  if (!modalidad) return null
  return {
    modalidad,
    anio: edicion?.anio || null,
    periodo: edicion?.periodo || '',
    cierre: cierre || null,
    cierreSupuesto: !!edicion?.cierre_supuesto && (cierre || null) === (edicion?.cierre || null),
    personaTipo: programa === 'FOCINE' ? (value.personaTipo || 'moral') : null,
    rodajeInconcluso: !!value.rodajeInconcluso,
  }
}
