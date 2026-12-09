import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import Choice from '../ui/Choice'
import { SECCIONES, avanceCuestionario } from '../../lib/cuestionario'

const SEP = '\n'   // las respuestas de varias opciones se guardan una por renglón

/* Campo de texto: guarda al salir, solo si cambió. Lo que la gente escribe va en negro. */
function Texto({ q, value, disabled, onSave, placeholder }) {
  const [v, setV] = useState(value || '')
  useEffect(() => { setV(value || '') }, [value])
  function commit() {
    const next = v.trim()
    if (next !== (value || '')) onSave(next)
  }
  const props = {
    id: `q-${q.id}`, value: v, disabled, placeholder,
    onChange: e => setV(e.target.value), onBlur: commit,
  }
  if (q.t === 'area') {
    // El campo crece con el texto, para que una respuesta larga se lea completa.
    const renglones = v.split('\n').reduce((n, linea) => n + Math.max(1, Math.ceil(linea.length / 42)), 0)
    return <textarea rows={Math.min(Math.max(3, renglones), 16)} {...props} />
  }
  return <input type="text" inputMode={q.t === 'number' ? 'numeric' : undefined} {...props} />
}

/**
 * Cuestionario "Punto de partida". Siempre abierto y editable: cada respuesta
 * se guarda sola al salir del campo.
 * canAnswer: quien produce o colabora. Los demás solo leen.
 * onCount({ done, total }): avance, para el encabezado y "Lo que sigue".
 */
export default function Cuestionario({ programId, userId, canAnswer, onCount }) {
  const [resp, setResp]   = useState(null)      // { clave: respuesta }
  const [lang, setLang]   = useState('es')
  const [error, setError] = useState('')
  const [falta, setFalta] = useState(false)     // la tabla todavía no existe (falta el SQL 020)

  useEffect(() => {
    let alive = true
    async function load() {
      const { data, error: err } = await supabase
        .from('proyecto_respuestas').select('clave, respuesta').eq('program_id', programId)
      if (!alive) return
      if (err) { console.error('Cuestionario:', err); setFalta(true); setResp({}); return }
      setResp(Object.fromEntries((data || []).map(r => [r.clave, r.respuesta])))
    }
    load()
    return () => { alive = false }
  }, [programId])

  useEffect(() => { if (resp && !falta) onCount?.(avanceCuestionario(resp)) }, [resp, falta])

  async function guardar(clave, valor) {
    setError('')
    const antes = resp
    const next = { ...resp }
    if (valor) next[clave] = valor; else delete next[clave]
    setResp(next)
    const res = valor
      ? await supabase.from('proyecto_respuestas').upsert(
          { program_id: programId, clave, respuesta: valor, updated_at: new Date().toISOString(), updated_by: userId || null },
          { onConflict: 'program_id,clave' })
      : await supabase.from('proyecto_respuestas').delete().eq('program_id', programId).eq('clave', clave)
    if (res.error) {
      console.error('Cuestionario:', res.error)
      setResp(antes)
      setError(lang === 'en' ? 'Could not save. Try again.' : 'No se pudo guardar. Intenta de nuevo.')
    }
  }

  if (resp === null) return <p className="cr-note" style={{ margin: 0 }}>Cargando…</p>
  if (falta) return <p className="cr-note" style={{ margin: 0 }}>El cuestionario todavía no está activado para este proyecto.</p>

  const en = lang === 'en'
  const sinContestar = en ? 'Not answered' : 'Sin contestar'

  return (
    <div className="cr-q">
      <div className="cr-qtop">
        <p className="cr-note" style={{ margin: 0 }}>
          {en ? 'It saves by itself when you leave each field. You can come back and edit any time.'
              : 'Se guarda solo al salir de cada campo. Puedes volver y corregir cuando quieras.'}
        </p>
        <span className="lang" role="group" aria-label="Idioma / Language">
          <button type="button" className={en ? undefined : 'on'} onClick={() => setLang('es')}>Español</button>
          <button type="button" className={en ? 'on' : undefined} onClick={() => setLang('en')}>English</button>
        </span>
      </div>

      {error && <p className="cr-err" role="alert" style={{ margin: '0 0 10px' }}>{error}</p>}

      {SECCIONES.map((s, i) => {
        const req = s.f.filter(q => !q.opt)
        const n = req.filter(q => String(resp[q.id] || '').trim() !== '').length
        return (
          <details key={s.es}>
            <summary>
              <span className="nm">{String(i + 1).padStart(2, '0')}  {en ? s.en : s.es}</span>
              <span className="ct">{req.length > 0 ? `${n} / ${req.length}` : (en ? 'Optional' : 'Opcional')}</span>
            </summary>
            <div className="cr-in">
              {s.f.map(q => {
                const v = resp[q.id] || ''
                const lleno = String(v).trim() !== ''
                const hint = en ? q.hen : q.hes
                return (
                  <div className="cr-qrow" key={q.id}>
                    <label htmlFor={`q-${q.id}`} className={lleno ? 'ok' : 'no'}>
                      {en ? q.en : q.es}
                      {q.opt && <small>{en ? ' · optional' : ' · opcional'}</small>}
                    </label>
                    <div className="a">
                      {q.t === 'one' || q.t === 'many' ? (
                        canAnswer ? (
                          <Choice
                            name={`q-${programId}-${q.id}`}
                            multiple={q.t === 'many'}
                            options={q.o.map(([es, eng]) => ({ value: es, label: en ? eng : es }))}
                            value={q.t === 'many' ? (v ? v.split(SEP) : []) : v}
                            onChange={val => guardar(q.id, q.t === 'many' ? val.join(SEP) : val)}
                          />
                        ) : (
                          <span className="hand">{lleno ? v.split(SEP).join(' · ') : sinContestar}</span>
                        )
                      ) : canAnswer ? (
                        <Texto q={q} value={v} placeholder={sinContestar} onSave={val => guardar(q.id, val)} />
                      ) : (
                        <span className={lleno ? 'hand' : 'cr-soft'}>{lleno ? v : sinContestar}</span>
                      )}
                      {hint && <small className="h">{hint}</small>}
                    </div>
                  </div>
                )
              })}
            </div>
          </details>
        )
      })}
    </div>
  )
}
