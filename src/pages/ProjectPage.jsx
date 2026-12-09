import { useEffect, useMemo, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useOrg } from '../context/OrgContext'
import { useProgramAccess } from '../hooks/useProgramAccess'
import { useStages } from '../hooks/useStages'
import { useProjectTypes } from '../hooks/useProjectTypes'
import CropMarks from '../components/ui/CropMarks'
import Row from '../components/ui/Row'
import Fold from '../components/ui/Fold'
import Choice from '../components/ui/Choice'
import UserBadge from '../components/ui/UserBadge'
import TwoMonthCalendar from '../components/project/TwoMonthCalendar'
import Carpeta, { carpetaCounts } from '../components/project/Carpeta'
import Ficha from '../components/project/Ficha'
import Material from '../components/project/Material'
import Logos from '../components/project/Logos'
import Equipo from '../components/project/Equipo'
import Foto from '../components/project/Foto'
import Aplicaciones from '../components/project/Aplicaciones'
import Cuestionario from '../components/project/Cuestionario'
import Sigue, { abrirEnPagina } from '../components/project/Sigue'
import CalendarioLigas from '../components/project/CalendarioLigas'
import ConvocatoriaFields, { toCarpetaConfig } from '../components/project/ConvocatoriaFields'
import { crearCarpeta, loadCatalog, nombreConvocatoria } from '../lib/convocatorias'
import {
  DOC_STATUS, changeActivityStatus, dayMonth, daysUntil, dueDate,
  projectCode, safeUrl, shortDate, todayIso,
} from '../lib/project'

const FORMATO = { largometraje: 'Largometraje', cortometraje: 'Cortometraje', acervo: 'Acervo', serie: 'Serie' }
const GENERO  = { ficcion: 'Ficción', documental: 'Documental' }
const RESULTADO = { preparacion: 'En preparación', registrada: 'Registrada', aprobada: 'Aprobada', no_aprobada: 'No aprobada', cancelada: 'Cancelada' }

/* Página del proyecto: lo que ve todo el equipo.
   Equipo y Eliminar viven aquí mismo; la pantalla de Gestión anterior ya no existe. */
export default function ProjectPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const { orgs, activeOrg, switchOrg, isAdmin: isMaster } = useOrg()
  const { memberPrograms, userRole, isAdmin, loading: accessLoading } = useProgramAccess()
  const { stages, stageLabels } = useStages()
  const { typeLabels } = useProjectTypes()

  const [program, setProgram]       = useState(null)
  const [activities, setActivities] = useState([])
  const [convs, setConvs]           = useState([])
  const [docs, setDocs]             = useState([])
  const [loading, setLoading]       = useState(true)
  const [saveError, setSaveError]   = useState('')
  const [teamCount, setTeamCount]   = useState(null)
  const [people, setPeople]         = useState({})     // { user_id: nombre } de quien ha movido documentos
  const [cuest, setCuest]           = useState(null)   // { done, total } del cuestionario
  const navigate = useNavigate()

  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      const [progRes, actRes, convRes, docRes] = await Promise.all([
        supabase.from('programs').select('*').eq('id', id).maybeSingle(),
        supabase.from('activities').select('*, responsible:participants(id,name)').eq('program_id', id),
        supabase.from('proyecto_convocatorias').select('*').eq('program_id', id).order('created_at'),
        supabase.from('proyecto_documentos').select('*').eq('program_id', id),
      ])
      if (!alive) return
      setProgram(progRes.data ?? null)
      setActivities(actRes.data ?? [])
      setConvs(convRes.data ?? [])
      setDocs(docRes.data ?? [])
      setLoading(false)
    }
    load()
    return () => { alive = false }
  }, [id])

  // Nombres de quienes han cambiado documentos, para mostrar "Último cambio"
  const editores = useMemo(() => [...new Set(docs.map(d => d.updated_by).filter(Boolean))].sort().join(','), [docs])
  useEffect(() => {
    if (!editores) return
    let alive = true
    supabase.from('user_profiles').select('user_id, email, full_name').in('user_id', editores.split(','))
      .then(({ data }) => {
        if (!alive || !data) return
        setPeople(Object.fromEntries(data.map(p => [p.user_id, p.full_name || p.email])))
      })
    return () => { alive = false }
  }, [editores])

  // Las etapas y los tipos dependen de la empresa activa: se alinea con la del proyecto
  useEffect(() => {
    if (program?.org_id && activeOrg?.id && program.org_id !== activeOrg.id) switchOrg(program.org_id)
  }, [program?.org_id, activeOrg?.id])

  const today = todayIso()
  const principales  = useMemo(() => convs.filter(c => c.nivel === 'principal'), [convs])
  const aplicaciones = useMemo(() => convs.filter(c => c.nivel === 'aplicacion'), [convs])

  const entregas = useMemo(() => {
    return [...activities].sort((a, b) => {
      const da = dueDate(a) || '9999', db = dueDate(b) || '9999'
      return da === db ? a.name.localeCompare(b.name, 'es') : da.localeCompare(db)
    })
  }, [activities])

  // Cierre que manda: el más próximo de las convocatorias principales; si no hay, el del proyecto
  const closing = useMemo(() => {
    const fechas = principales.map(c => c.cierre).filter(Boolean).sort()
    const proxima = fechas.find(f => f >= today) || fechas[fechas.length - 1]
    return proxima || (program?.target_end_date ? program.target_end_date.slice(0, 10) : null)
  }, [principales, program?.target_end_date, today])

  // Todo lo que tiene fecha entra al calendario
  const due = useMemo(() => {
    const map = {}
    const put = (k, item) => { if (k) (map[k] = map[k] || []).push(item) }
    docs.forEach(d => {
      if (d.estado === 'no_aplica') return
      put(d.fecha_limite, { name: [d.codigo, d.nombre].filter(Boolean).join(' · '), who: d.responsables || '', done: d.estado === 'listo' })
    })
    entregas.forEach(a => put(dueDate(a), { name: a.name, who: a.responsible?.name || '', done: a.status === 'delivered' }))
    principales.forEach(c => put(c.cierre, { name: `Cierre ${c.nombre}`, who: c.cierre_supuesto ? 'Fecha supuesta' : 'Fecha límite', done: false }))
    aplicaciones.forEach(c => put(c.cierre, { name: c.nombre, who: 'Aplicación', done: false }))
    if (principales.length === 0 && closing) put(closing, { name: 'Cierre', who: 'Fecha límite', done: false })
    return map
  }, [docs, entregas, principales, aplicaciones, closing])

  if (loading || accessLoading) {
    return <div className="cr" style={{ minHeight: '100vh' }}><div className="cr-wrap"><p className="cr-note" style={{ paddingTop: 60 }}>Cargando…</p></div></div>
  }

  const role = userRole(id)
  const hasAccess = isAdmin || memberPrograms.includes(id)
  if (!program || !hasAccess) {
    return (
      <div className="cr" style={{ minHeight: '100vh' }}>
        <CropMarks />
        <div className="cr-wrap">
          <div className="cr-top"><Link to="/">SIPROFILM</Link></div>
          <p className="cr-note" style={{ paddingTop: '12vh' }}>
            {program ? 'No tienes acceso a este proyecto.' : 'Proyecto no encontrado.'}
          </p>
        </div>
      </div>
    )
  }

  const canManage = isAdmin || role === 'admin' || role === 'producer'
  const canDeliver = canManage || role === 'collaborator'
  const perms = { manage: canManage, deliver: canDeliver }

  const org = orgs.find(o => o.id === program.org_id)
  const tipo = [...new Set([
    GENERO[program.genero] || program.content_type,
    FORMATO[program.formato] || typeLabels[program.project_type] || program.project_type,
  ].filter(Boolean))].join(' · ')

  const stageIndex = stages.findIndex(s => s.key === program.stage)
  const stageName = stageLabels[program.stage] || program.stage || ''

  const docsReales = docs.filter(d => !d.parent_id)
  const kDocs = carpetaCounts(docsReales)
  const delivered = activities.filter(a => a.status === 'delivered').length
  const left = daysUntil(closing)

  // El cuestionario de punto de partida es para películas; un acervo no lo lleva.
  const conCuestionario = program.formato !== 'acervo'

  const driveUrl = safeUrl(program.google_drive_link)
  const materialCount = (driveUrl ? 1 : 0) + (program.existing_materials ? 1 : 0) + (Array.isArray(program.materiales) ? program.materiales.length : 0)

  /* ---- Entregas (actividades de la gestión anterior) ---- */
  async function setStatus(activity, newStatus) {
    setSaveError('')
    const before = activity.status
    setActivities(list => list.map(a => a.id === activity.id ? { ...a, status: newStatus } : a))
    const { error } = await changeActivityStatus({ activity, newStatus, program })
    if (error) {
      setActivities(list => list.map(a => a.id === activity.id ? { ...a, status: before } : a))
      setSaveError('No se pudo guardar el cambio. Intenta de nuevo.')
    }
  }

  /* ---- Documentos de carpeta ---- */
  const docActions = {
    async update(doc, patch) {
      setSaveError('')
      setDocs(list => list.map(d => d.id === doc.id ? { ...d, ...patch } : d))
      const { error } = await supabase.from('proyecto_documentos')
        .update({ ...patch, updated_at: new Date().toISOString(), updated_by: user?.id || null })
        .eq('id', doc.id)
      if (error) {
        setDocs(list => list.map(d => d.id === doc.id ? doc : d))
        setSaveError('No se pudo guardar el cambio. Intenta de nuevo.')
      }
    },
    async add({ convocatoriaId, parent, grupo, grupoNombre, nombre }) {
      setSaveError('')
      const convId = parent ? parent.convocatoria_id : convocatoriaId
      const hermanos = docs.filter(d => d.convocatoria_id === convId &&
        (parent ? d.parent_id === parent.id : !d.parent_id && (d.grupo || '') === (grupo || '')))
      let codigo
      if (parent) {
        codigo = `${parent.codigo || ''}.${hermanos.length + 1}`.replace(/^\./, '')
      } else {
        const nums = hermanos.map(d => parseInt(String(d.codigo || '').replace(/^\D+/, ''), 10)).filter(n => !isNaN(n))
        codigo = `${grupo}${(nums.length ? Math.max(...nums) : 0) + 1}`
      }
      const orden = (hermanos.length ? Math.max(...hermanos.map(d => d.orden || 0)) : (parent?.orden || 0)) + 1
      const { data, error } = await supabase.from('proyecto_documentos').insert({
        program_id: id, convocatoria_id: convId, parent_id: parent?.id || null,
        grupo: parent ? parent.grupo : grupo, grupo_nombre: parent ? parent.grupo_nombre : grupoNombre,
        codigo, nombre, orden, de_plantilla: false, updated_by: user?.id || null,
      }).select().single()
      if (error) return setSaveError('No se pudo agregar. Intenta de nuevo.')
      setDocs(list => [...list, data])
    },
    async remove(doc) {
      setSaveError('')
      const { error } = await supabase.from('proyecto_documentos').delete().eq('id', doc.id)
      if (error) return setSaveError('No se pudo quitar. Intenta de nuevo.')
      setDocs(list => list.filter(d => d.id !== doc.id && d.parent_id !== doc.id))
    },
  }

  /* ---- Aplicaciones ---- */
  async function addAplicacion({ nombre, liga, cierre }) {
    setSaveError('')
    const { data, error } = await supabase.from('proyecto_convocatorias')
      .insert({ program_id: id, nivel: 'aplicacion', nombre, liga, cierre, created_by: user?.id || null })
      .select().single()
    if (error) { setSaveError('No se pudo agregar la aplicación.'); return false }
    setConvs(list => [...list, data])
    return true
  }
  async function removeConv(conv) {
    setSaveError('')
    const { error } = await supabase.from('proyecto_convocatorias').delete().eq('id', conv.id)
    if (error) return setSaveError('No se pudo quitar. Intenta de nuevo.')
    setConvs(list => list.filter(c => c.id !== conv.id))
    setDocs(list => list.filter(d => d.convocatoria_id !== conv.id))
  }
  async function updateConv(conv, patch) {
    setSaveError('')
    setConvs(list => list.map(c => c.id === conv.id ? { ...c, ...patch } : c))
    const { error } = await supabase.from('proyecto_convocatorias').update(patch).eq('id', conv.id)
    if (error) {
      setConvs(list => list.map(c => c.id === conv.id ? conv : c))
      setSaveError('No se pudo guardar el cambio. Intenta de nuevo.')
    }
  }

  // Ficha: guarda el cambio y, si falla, regresa a lo que había.
  async function updateFicha(patch) {
    const antes = program
    setProgram(p => ({ ...p, ...patch }))
    const { error } = await supabase.from('programs').update(patch).eq('id', id)
    if (error) { console.error('Ficha:', error); setProgram(antes) }
  }

  async function setArchivado(valor) {
    setSaveError('')
    const { error } = await supabase.from('programs').update({ archivado: valor }).eq('id', id)
    if (error) return setSaveError('No se pudo guardar el cambio. Intenta de nuevo.')
    setProgram(p => ({ ...p, archivado: valor }))
  }

  function onCarpetaCreada({ convocatoria, documentos }) {
    setConvs(list => [...list, convocatoria])
    setDocs(list => [...list, ...(documentos || [])])
  }

  return (
    <div className="cr" style={{ minHeight: '100vh' }}>
      <CropMarks />
      <UserBadge />
      <main className="cr-wrap">
        <div className="cr-top">
          <span>
            <Link to="/">SIPROFILM</Link> / {org ? org.name : 'Empresa por definir'}
            {program.archivado ? ' / Archivo' : ''}
          </span>
          {/* Archivar un proyecto: solo la administradora */}
          {isMaster && (
            <span style={{ display: 'flex', gap: 22 }}>
              <button type="button" className="cr-linkbtn" onClick={() => setArchivado(!program.archivado)}>
                {program.archivado ? 'Reactivar' : 'Archivar'}
              </button>
            </span>
          )}
        </div>

        {/* Encabezado */}
        <div className="cr-hero">
          <div>
            {/* El tamaño del título se ajusta a su palabra más larga, para que ninguna se parta */}
            <h1 className="cr-h1" style={{ '--w': Math.max(1, ...program.name.split(/\s+/).map(w => w.length)) }}>{program.name}</h1>
            <div className="cr-block">
              <Row label="Dirección">{program.director}</Row>
              <Row label="Tipo">{tipo}</Row>
              <Row label="Empresa">{org?.name}</Row>
            </div>
            <Logos program={program} canManage={canManage} onUpdate={updateFicha} />
          </div>
          <Foto program={program} canManage={canManage} onChange={v => setProgram(p => ({ ...p, foto_path: v }))} />
        </div>

        {/* Línea de estado */}
        <div>
          <div className="cr-s1">
            <span className="code">{projectCode(program.name)}</span>
            {principales.length > 0
              ? principales.map(c => <span key={c.id}>{c.nombre.split(' · ')[0]}{c.anio ? ` ${c.anio}` : ''}</span>)
              : (tipo && <span>{tipo}</span>)}
            {/* Cinco puntos que se llenan con el avance de la carpeta; sin carpeta, las etapas del proyecto */}
            {docsReales.length > 0 ? (
              <span className="cr-dots" role="img" aria-label={`Carpeta: ${kDocs.done} de ${kDocs.total} documentos listos`}>
                {[0, 1, 2, 3, 4].map(j => {
                  const z = 8 + j * 4
                  const on = kDocs.done > 0 && kDocs.done / kDocs.total > j / 5
                  return <i key={j} className={on ? 'on' : undefined} style={{ width: z, height: z }} />
                })}
              </span>
            ) : stages.length > 0 && stageIndex >= 0 && (
              <span className="cr-dots" role="img" aria-label={`Etapa ${stageIndex + 1} de ${stages.length}: ${stageName}`}>
                {stages.map((s, j) => {
                  const z = 8 + j * (stages.length > 6 ? 2 : 4)
                  return <i key={s.key} className={j <= stageIndex ? 'on' : undefined} style={{ width: z, height: z }} />
                })}
              </span>
            )}
          </div>
          <div className="cr-s2">
            {stageName && <span>Etapa : <b>{stageName}</b></span>}
            {closing && <span>Cierre : <b className="dl">{shortDate(closing)}</b></span>}
            {left !== null && (left >= 0
              ? <span>Faltan : <b>{left}</b> {left === 1 ? 'día' : 'días'}</span>
              : <span>Venció hace : <b className="dl">{-left}</b> {left === -1 ? 'día' : 'días'}</span>)}
            {docsReales.length > 0
              ? <span>Carpeta : <b>{kDocs.done}/{kDocs.total}</b></span>
              : activities.length > 0 && <span>Entregas : <b>{delivered}/{activities.length}</b></span>}
          </div>
        </div>

        {/* Lo que sigue: las próximas entregas, sin tener que abrir la carpeta */}
        <Sigue
          docs={docs}
          storageKey={`siprofilm-area-${id}`}
          primero={conCuestionario && cuest && cuest.done < cuest.total ? (
            <li key="cuestionario">
              <span className="d">Ya</span>
              <span className="t">
                Contestar el cuestionario
                <small>{cuest.done} de {cuest.total} contestadas · Dirección y guion</small>
              </span>
              <button type="button" className="go" onClick={() => abrirEnPagina('fold-cuestionario')}>Abrir</button>
            </li>
          ) : null}
        />

        {/* Calendario de dos meses */}
        <TwoMonthCalendar due={due} closing={closing} />
        <CalendarioLigas program={program} />

        {saveError && <p className="cr-err" role="alert" style={{ marginTop: 30 }}>{saveError}</p>}

        {/* Secciones plegadas */}
        <div className="cr-folds">
          {conCuestionario && (
            <Fold id="fold-cuestionario" name="Cuestionario"
                  count={cuest ? `${cuest.done} de ${cuest.total} contestadas` : 'Punto de partida'}>
              <Cuestionario programId={id} userId={user?.id} canAnswer={canDeliver} onCount={setCuest} />
            </Fold>
          )}

          {principales.map(c => {
            const propios = docs.filter(d => d.convocatoria_id === c.id)
            const k = carpetaCounts(propios.filter(d => !d.parent_id))
            return (
              <Fold key={c.id} name={`Carpeta ${c.nombre.split(' · ')[0]}`}
                    count={`${k.done} de ${k.total} listos${c.cierre ? ` · cierre ${shortDate(c.cierre)}` : ''}`}>
                <div className="cr-block" style={{ marginBottom: 14 }}>
                  <Row label="Convocatoria">{c.nombre}{c.anio ? ` · ${c.anio}` : ''}</Row>
                  <Row label="Cierre">
                    {c.cierre ? `${shortDate(c.cierre)}${c.cierre_supuesto ? ' · fecha supuesta' : ''}` : 'Sin fecha publicada'}
                  </Row>
                  <Row label="Estado">
                    {canManage ? (
                      <select className="cr-inlsel" value={c.estado} aria-label="Estado de la convocatoria"
                              onChange={e => updateConv(c, { estado: e.target.value })}>
                        {Object.entries(RESULTADO).map(([k2, l]) => <option key={k2} value={k2}>{l}</option>)}
                      </select>
                    ) : RESULTADO[c.estado]}
                  </Row>
                </div>
                <Carpeta docs={propios} perms={perms} people={people}
                         actions={{ ...docActions, add: args => docActions.add({ ...args, convocatoriaId: c.id }) }} />
                {/* Borrar una carpeta completa: solo la administradora (SQL 016 lo respalda) */}
                {isMaster && <QuitarCarpeta onConfirm={() => removeConv(c)} />}
              </Fold>
            )
          })}

          {canManage && program.formato !== 'serie' && (
            <Fold name="Agregar convocatoria" count="FOCINE o EFICINE">
              <AgregarConvocatoria program={program} userId={user?.id} existentes={principales} onCreated={onCarpetaCreada} />
            </Fold>
          )}

          <Fold name="Aplicaciones" count={aplicaciones.length === 0 ? 'Festivales, labs y fondos' : `${aplicaciones.length}`}>
            <Aplicaciones items={aplicaciones} canManage={canManage} onAdd={addAplicacion} onRemove={removeConv} />
          </Fold>

          {entregas.length > 0 && (
            <Fold name="Entregas" count={`${activities.length} ${activities.length === 1 ? 'entrega' : 'entregas'} · ${delivered} ${delivered === 1 ? 'entregada' : 'entregadas'}`}>
              {entregas.map(a => {
                const k = dueDate(a)
                const late = k && k < today && a.status !== 'delivered'
                const sCls = a.status === 'blocked' ? 's x' : a.status === 'pending' ? 's' : 's b'
                return (
                  <div className="cr-doc" key={a.id}>
                    <span className="n">{a.name}</span>
                    <span className="who">{a.responsible?.name || 'Sin responsable'}</span>
                    <span className={sCls}>
                      {canDeliver ? (
                        <select value={a.status} aria-label={`Estado de ${a.name}`} onChange={e => setStatus(a, e.target.value)}>
                          {Object.entries(DOC_STATUS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                        </select>
                      ) : (DOC_STATUS[a.status] || a.status)}
                    </span>
                    <span className={late ? 'f late' : 'f'}>{k ? dayMonth(k) : '—'}</span>
                  </div>
                )
              })}
              <p className="cr-note">Actividades de la gestión anterior. En rojo, las que ya pasaron y no se han entregado.</p>
            </Fold>
          )}

          <Fold name="Equipo" count={teamCount === null ? 'Quién entra a esta página' : teamCount === 0 ? (canManage ? 'Solo tú' : 'Sin integrantes') : `${teamCount} ${teamCount === 1 ? 'persona' : 'personas'}`}>
            <Equipo programId={id} programName={program.name} onCount={setTeamCount} canManage={canManage} />
          </Fold>

          <Fold name="Ficha completa" count="Créditos y logline">
            <Ficha
              program={program} canManage={canManage} onUpdate={updateFicha}
              fijos={[
                { label: 'Empresa', value: org?.name },
                { label: 'Tipo', value: tipo },
                { label: 'Etapa', value: stageName },
                { label: 'Inicio', value: program.start_date ? shortDate(program.start_date) : '' },
                { label: 'Cierre', value: closing ? shortDate(closing) : '' },
              ]}
            />
          </Fold>

          <Fold name="Material" count={materialCount === 0 ? 'Sin material' : `${materialCount} ${materialCount === 1 ? 'elemento' : 'elementos'}`}>
            <Material program={program} canManage={canManage} onUpdate={updateFicha}>
              {(driveUrl || program.existing_materials) ? (
                <div className="cr-block" style={{ marginBottom: 10 }}>
                  <Row label="Drive" plain>
                    {driveUrl ? <a href={driveUrl} target="_blank" rel="noopener noreferrer">Abrir carpeta ↗</a> : null}
                  </Row>
                  <Row label="Ya existe" plain>{program.existing_materials}</Row>
                </div>
              ) : null}
            </Material>
          </Fold>
        </div>

        {isMaster && <EliminarProyecto program={program} onDeleted={() => navigate('/')} />}

        <div className="cr-sig">SIPROFILM · {org?.name || 'Empresa por definir'}</div>
      </main>
    </div>
  )
}

/* Eliminar el proyecto completo: solo la administradora, y hay que escribir el título. */
function EliminarProyecto({ program, onDeleted }) {
  const [open, setOpen] = useState(false)
  const [texto, setTexto] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const coincide = texto.trim().toLowerCase() === program.name.trim().toLowerCase()

  async function eliminar(e) {
    e.preventDefault()
    if (!coincide) return
    setBusy(true); setErr('')
    // Archivos del proyecto (foto, logos, PDFs). Si alguno no se puede borrar, no detiene lo demás.
    try {
      const bucket = supabase.storage.from('proyectos')
      const rutas = [program.foto_path, ...(program.logos || []).map(l => l.path), ...(program.materiales || []).map(m => m.path)].filter(Boolean)
      if (rutas.length) await bucket.remove(rutas)
    } catch (_) { /* sigue */ }
    await supabase.from('activities').delete().eq('program_id', program.id)
    const { error } = await supabase.from('programs').delete().eq('id', program.id)
    if (error) { console.error('Eliminar proyecto:', error); setBusy(false); return setErr('No se pudo eliminar. Intenta de nuevo.') }
    onDeleted()
  }

  if (!open) {
    return <p className="cr-rm cr-del"><button type="button" onClick={() => setOpen(true)}>Eliminar proyecto</button></p>
  }
  return (
    <form className="cr-del open" onSubmit={eliminar}>
      <p className="cr-stop">Se borra {program.name} con sus carpetas, documentos, equipo, foto y PDFs. No se puede deshacer. Los archivos de Drive no se tocan.</p>
      <input type="text" value={texto} autoFocus placeholder={`Escribe ${program.name} para confirmar`} aria-label="Título del proyecto"
             onChange={e => setTexto(e.target.value)} />
      <span className="cr-rm" style={{ display: 'flex', gap: 22 }}>
        <button type="submit" disabled={!coincide || busy}>{busy ? 'Eliminando…' : 'Eliminar para siempre'}</button>
        <button type="button" onClick={() => { setOpen(false); setTexto(''); setErr('') }}>Cancelar</button>
      </span>
      {err && <p className="cr-err" role="alert">{err}</p>}
    </form>
  )
}

/* Quitar una carpeta completa pide confirmar: borra también sus documentos. */
function QuitarCarpeta({ onConfirm }) {
  const [ask, setAsk] = useState(false)
  return (
    <p className="cr-rm" style={{ display: 'flex', gap: 18, marginTop: 22 }}>
      {ask
        ? <><span className="cr-stop">Se borran la carpeta y sus documentos (no los archivos de Drive).</span>
            <button type="button" onClick={onConfirm}>Sí, quitar</button>
            <button type="button" onClick={() => setAsk(false)}>Cancelar</button></>
        : <button type="button" onClick={() => setAsk(true)}>Quitar esta carpeta</button>}
    </p>
  )
}

/* Agregar FOCINE o EFICINE a un proyecto que ya existe */
function AgregarConvocatoria({ program, userId, existentes, onCreated }) {
  const [catalog, setCatalog] = useState(null)
  const [programa, setPrograma] = useState('')
  const [value, setValue] = useState({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { loadCatalog().then(setCatalog) }, [])
  useEffect(() => { setValue({}) }, [programa])

  const opciones = [
    { value: 'FOCINE', label: 'FOCINE' },
    ...(program.formato === 'largometraje' || !program.formato ? [{ value: 'EFICINE', label: 'EFICINE' }] : []),
  ]

  async function crear() {
    setError('')
    const cfg = toCarpetaConfig(catalog, programa, program.formato, program.genero, value)
    if (!cfg) return setError('Elige la modalidad.')
    const nombre = nombreConvocatoria(cfg.modalidad, cfg.periodo)
    if (existentes.some(c => c.nombre === nombre && (c.anio || null) === (cfg.anio || null)))
      return setError('Este proyecto ya tiene esa convocatoria.')
    setSaving(true)
    const r = await crearCarpeta({ programId: program.id, userId, cfg })
    setSaving(false)
    if (r.error) return setError('No se pudo crear la carpeta. Intenta de nuevo.')
    onCreated(r)
    setPrograma('')
  }

  if (!catalog) return <p className="cr-note" style={{ margin: 0 }}>Cargando catálogo…</p>
  return (
    <div className="cr-block" style={{ gap: 16, maxWidth: 620 }}>
      <Choice name="agregar-programa" options={opciones} value={programa} onChange={setPrograma} />
      {programa && (
        <>
          <ConvocatoriaFields programa={programa} formato={program.formato} genero={program.genero}
                              catalog={catalog} value={value} onChange={setValue} />
          {error && <p className="cr-err" role="alert">{error}</p>}
          <div><button type="button" className="cr-btn" disabled={saving} onClick={crear}>
            {saving ? 'Creando…' : 'Crear carpeta'}
          </button></div>
        </>
      )}
    </div>
  )
}
