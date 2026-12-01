import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useOrg } from '../context/OrgContext'
import Choice from '../components/ui/Choice'
import ConvocatoriaFields, { toCarpetaConfig } from '../components/project/ConvocatoriaFields'
import { crearCarpeta, loadCatalog } from '../lib/convocatorias'
import { todayIso } from '../lib/project'

const FORMATOS = [
  { value: 'largometraje', label: 'Largometraje' },
  { value: 'cortometraje', label: 'Cortometraje' },
  { value: 'acervo',       label: 'Acervo' },
  { value: 'serie',        label: 'Serie' },
]
const GENEROS = [
  { value: 'ficcion',    label: 'Ficción' },
  { value: 'documental', label: 'Documental' },
]
const PROGRAMAS = [
  { value: 'FOCINE',  label: 'FOCINE' },
  { value: 'EFICINE', label: 'EFICINE' },
]
const GENERO_LABEL = { ficcion: 'Ficción', documental: 'Documental' }

/* Alta de proyecto: cinco preguntas. Lo demás (empresa, equipo, foto) se agrega después. */
export default function NuevoProyecto() {
  const { user } = useAuth()
  const { orgs } = useOrg()
  const navigate = useNavigate()

  const [catalog, setCatalog] = useState({ modalidades: [], ediciones: [] })
  const [nombre, setNombre]     = useState('')
  const [formato, setFormato]   = useState('largometraje')
  const [genero, setGenero]     = useState('')
  const [programas, setProgramas] = useState([])          // [] = sin convocatoria
  const [cfg, setCfg]           = useState({ FOCINE: {}, EFICINE: {} })
  const [director, setDirector] = useState('')
  const [orgId, setOrgId]       = useState('')
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState('')

  useEffect(() => { loadCatalog().then(setCatalog) }, [])

  const esSerie  = formato === 'serie'
  const esAcervo = formato === 'acervo'

  // Las series entran solo en modo desarrollo; EFICINE es solo para largometrajes.
  useEffect(() => {
    if (esSerie) setProgramas([])
    else if (formato !== 'largometraje') setProgramas(p => p.filter(x => x !== 'EFICINE'))
    if (esAcervo) setGenero('')
    setCfg({ FOCINE: {}, EFICINE: {} })
  }, [formato])
  useEffect(() => { setCfg({ FOCINE: {}, EFICINE: {} }) }, [genero])

  const programasDisponibles = esSerie ? [] : PROGRAMAS.filter(p => p.value === 'FOCINE' || formato === 'largometraje')

  async function crear(e) {
    e.preventDefault()
    setError('')
    const titulo = nombre.trim()
    if (!titulo) return setError('Falta el título.')
    if (!esAcervo && !genero) return setError('Elige ficción o documental.')

    const carpetas = []
    for (const prog of programas) {
      const c = toCarpetaConfig(catalog, prog, formato, genero, cfg[prog] || {})
      if (!c) return setError(`Elige la modalidad de ${prog}.`)
      carpetas.push(c)
    }
    const cierres = carpetas.map(c => c.cierre).filter(Boolean).sort()

    setSaving(true)
    const { data: program, error: pErr } = await supabase
      .from('programs')
      .insert({
        name: titulo,
        start_date: todayIso(),
        org_id: orgId || null,
        stage: 'desarrollo',
        formato,
        genero: esAcervo ? null : genero,
        content_type: esAcervo ? null : GENERO_LABEL[genero],
        director: director.trim() || null,
        target_end_date: cierres[0] || null,
        created_by: user?.id || null,
      })
      .select()
      .single()

    if (pErr) {
      setSaving(false)
      return setError(pErr.code === '23505'
        ? 'Ya existe un proyecto con ese título. Usa otro o revisa el Archivo.'
        : 'No se pudo crear el proyecto. Intenta de nuevo.')
    }

    for (const c of carpetas) {
      const r = await crearCarpeta({ programId: program.id, userId: user?.id, cfg: c })
      if (r.error) {
        setSaving(false)
        setError('El proyecto se creó, pero una carpeta no. Ábrelo y agrégala desde ahí.')
        return navigate(`/programas/${program.id}`)
      }
    }
    navigate(`/programas/${program.id}`)
  }

  return (
    <div className="cr">
      <div className="cr-wrap">
        <div className="cr-top" style={{ paddingTop: 44 }}>
          <span><Link to="/">SIPROFILM</Link> / Nuevo proyecto</span>
        </div>

        <form className="cr-form" onSubmit={crear}>
          <div className="cr-row">
            <label className="cr-l" htmlFor="np-titulo">1 · Título</label>
            <div className="cr-v">
              <input id="np-titulo" className="big" type="text" value={nombre} autoFocus
                     onChange={e => setNombre(e.target.value)} />
            </div>
          </div>

          <div className="cr-row">
            <div className="cr-l">2 · Formato</div>
            <div className="cr-v">
              <Choice name="formato" options={FORMATOS} value={formato} onChange={setFormato} />
              {esSerie && <p className="cr-note">Las series entran solo en modo desarrollo, sin convocatoria.</p>}
            </div>
          </div>

          {!esAcervo && (
            <div className="cr-row">
              <div className="cr-l">3 · Género</div>
              <div className="cr-v"><Choice name="genero" options={GENEROS} value={genero} onChange={setGenero} /></div>
            </div>
          )}

          <div className="cr-row">
            <div className="cr-l">4 · Convocatoria</div>
            <div className="cr-v">
              {programasDisponibles.length === 0 ? (
                <span className="cr-soft">Solo desarrollo</span>
              ) : (
                <>
                  <Choice name="programas" multiple options={programasDisponibles} value={programas} onChange={setProgramas} />
                  <p className="cr-note">
                    {programas.length === 0
                      ? 'Sin marcar nada, el proyecto nace como desarrollo. La convocatoria se puede agregar después.'
                      : 'Se pueden marcar las dos.'}
                  </p>
                </>
              )}
              {programas.map(prog => (
                <div className="cr-sub" key={prog} style={{ textTransform: 'none' }}>
                  <div className="cr-h2" style={{ marginBottom: 12 }}>{prog}</div>
                  <ConvocatoriaFields
                    programa={prog} formato={formato} genero={genero} catalog={catalog}
                    value={cfg[prog] || {}}
                    onChange={v => setCfg(c => ({ ...c, [prog]: v }))}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="cr-row">
            <label className="cr-l" htmlFor="np-dir">5 · Dirección</label>
            <div className="cr-v">
              <input id="np-dir" className="big" style={{ fontSize: 16 }} type="text" value={director}
                     placeholder="Nombre de quien dirige" onChange={e => setDirector(e.target.value)} />
            </div>
          </div>

          <div className="cr-row">
            <label className="cr-l" htmlFor="np-org">Empresa</label>
            <div className="cr-v">
              <div className="cr-ctl" style={{ gridTemplateColumns: '1fr' }}>
                <select id="np-org" value={orgId} onChange={e => setOrgId(e.target.value)}>
                  <option value="">Por definir</option>
                  {orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
              <p className="cr-note">Opcional. Se puede decidir después.</p>
            </div>
          </div>

          <div className="cr-row">
            <div className="cr-l" />
            <div className="cr-v">
              {error && <p className="cr-err" role="alert" style={{ marginBottom: 14 }}>{error}</p>}
              <button type="submit" className="cr-btn" disabled={saving}>
                {saving ? 'Creando…' : 'Crear proyecto'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
