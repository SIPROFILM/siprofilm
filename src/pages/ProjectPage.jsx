import { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useOrg } from '../context/OrgContext'
import { useProgramAccess } from '../hooks/useProgramAccess'
import { useStages } from '../hooks/useStages'
import { useProjectTypes } from '../hooks/useProjectTypes'
import CropMarks from '../components/ui/CropMarks'
import Row from '../components/ui/Row'
import Fold from '../components/ui/Fold'
import TwoMonthCalendar from '../components/project/TwoMonthCalendar'
import {
  DOC_STATUS, changeActivityStatus, dayMonth, daysUntil, dueDate,
  projectCode, safeUrl, shortDate, todayIso,
} from '../lib/project'

/* Página del proyecto: lo que ve todo el equipo.
   La gestión de actividades de siempre vive en /programas/:id/gestion. */
export default function ProjectPage() {
  const { id } = useParams()
  const { orgs, activeOrg, switchOrg } = useOrg()
  const { memberPrograms, userRole, isAdmin, loading: accessLoading } = useProgramAccess()
  const { stages, stageLabels } = useStages()
  const { typeLabels } = useProjectTypes()

  const [program, setProgram]       = useState(null)
  const [activities, setActivities] = useState([])
  const [loading, setLoading]       = useState(true)
  const [saveError, setSaveError]   = useState('')

  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      const [progRes, actRes] = await Promise.all([
        supabase.from('programs').select('*').eq('id', id).maybeSingle(),
        supabase.from('activities').select('*, responsible:participants(id,name)').eq('program_id', id),
      ])
      if (!alive) return
      setProgram(progRes.data ?? null)
      setActivities(actRes.data ?? [])
      setLoading(false)
    }
    load()
    return () => { alive = false }
  }, [id])

  // Las etapas y los tipos dependen de la empresa activa: se alinea con la del proyecto
  useEffect(() => {
    if (program?.org_id && activeOrg?.id && program.org_id !== activeOrg.id) switchOrg(program.org_id)
  }, [program?.org_id, activeOrg?.id])

  const today = todayIso()

  const docs = useMemo(() => {
    return [...activities].sort((a, b) => {
      const da = dueDate(a) || '9999', db = dueDate(b) || '9999'
      return da === db ? a.name.localeCompare(b.name, 'es') : da.localeCompare(db)
    })
  }, [activities])

  const closing = program?.target_end_date ? program.target_end_date.slice(0, 10) : null

  const due = useMemo(() => {
    const map = {}
    docs.forEach(a => {
      const k = dueDate(a)
      if (!k) return
      ;(map[k] = map[k] || []).push({ name: a.name, who: a.responsible?.name || '', done: a.status === 'delivered' })
    })
    if (closing) (map[closing] = map[closing] || []).push({ name: 'Cierre', who: 'Fecha límite', done: false })
    return map
  }, [docs, closing])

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

  const org = orgs.find(o => o.id === program.org_id)
  const tipo = [...new Set([
    program.content_type,
    typeLabels[program.project_type] || program.project_type,
  ].filter(Boolean))].join(' · ')

  // Etapa: posición del proyecto dentro de las etapas de su empresa
  const stageIndex = stages.findIndex(s => s.key === program.stage)
  const stageName = stageLabels[program.stage] || program.stage || ''

  const delivered = activities.filter(a => a.status === 'delivered').length
  const left = daysUntil(closing)

  const driveUrl = safeUrl(program.google_drive_link)
  const materialCount = (driveUrl ? 1 : 0) + (program.existing_materials ? 1 : 0)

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

  return (
    <div className="cr" style={{ minHeight: '100vh' }}>
      <CropMarks />
      <main className="cr-wrap">
        <div className="cr-top">
          <span>
            <Link to="/">SIPROFILM</Link>{org ? ` / ${org.name}` : ''}
          </span>
          {canManage && <Link to={`/programas/${id}/gestion`} className="cr-soft">Gestión</Link>}
        </div>

        {/* Encabezado */}
        <div className="cr-hero">
          <div>
            <h1 className="cr-h1">{program.name}</h1>
            <div className="cr-block">
              <Row label="Dirección">{program.director}</Row>
              <Row label="Tipo">{tipo}</Row>
              <Row label="Empresa">{org?.name}</Row>
            </div>
          </div>
          <div className="cr-photo">Sin foto todavía</div>
        </div>

        {/* Línea de estado */}
        <div>
          <div className="cr-s1">
            <span className="code">{projectCode(program.name)}</span>
            {tipo && <span>{tipo}</span>}
            {stages.length > 0 && stageIndex >= 0 && (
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
            <span>Entregas : <b>{delivered}/{activities.length}</b></span>
          </div>
        </div>

        {/* Calendario de dos meses */}
        <TwoMonthCalendar due={due} closing={closing} />

        {/* Secciones plegadas */}
        <div className="cr-folds">
          <Fold name="Entregas" count={`${activities.length} ${activities.length === 1 ? 'entrega' : 'entregas'} · ${delivered} ${delivered === 1 ? 'entregada' : 'entregadas'}`}>
            {docs.length === 0 && <p className="cr-note" style={{ margin: 0 }}>Todavía no hay entregas registradas.</p>}
            {docs.map(a => {
              const k = dueDate(a)
              const late = k && k < today && a.status !== 'delivered'
              const sCls = a.status === 'blocked' ? 's x' : a.status === 'pending' ? 's' : 's b'
              return (
                <div className="cr-doc" key={a.id}>
                  <span className="n">{a.name}</span>
                  <span className="who">{a.responsible?.name || 'Sin responsable'}</span>
                  <span className={sCls}>
                    {canDeliver ? (
                      <select
                        value={a.status}
                        aria-label={`Estado de ${a.name}`}
                        onChange={e => setStatus(a, e.target.value)}
                      >
                        {Object.entries(DOC_STATUS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                      </select>
                    ) : (DOC_STATUS[a.status] || a.status)}
                  </span>
                  <span className={late ? 'f late' : 'f'}>{k ? dayMonth(k) : '—'}</span>
                </div>
              )
            })}
            {saveError && <p className="cr-note" role="alert" style={{ color: 'var(--stop)' }}>{saveError}</p>}
            <p className="cr-note">La fecha es la fecha límite de cada entrega; en rojo si ya pasó y no se ha entregado.</p>
          </Fold>

          <Fold name="Ficha completa" count="Créditos y logline">
            <div className="cr-block">
              <Row label="Dirección">{program.director}</Row>
              <Row label="Guion">{program.writers}</Row>
              <Row label="Producción">{program.producer}</Row>
              <Row label="Empresa">{org?.name}</Row>
              <Row label="Tipo">{tipo}</Row>
              <Row label="Género">{program.genre}</Row>
              <Row label="Talento">{program.confirmed_talent}</Row>
              <Row label="Etapa">{stageName}</Row>
              <Row label="Inicio">{program.start_date ? shortDate(program.start_date) : ''}</Row>
              <Row label="Cierre">{closing ? shortDate(closing) : ''}</Row>
              <Row label="Distribución">{program.distribution_channel}</Row>
              <Row label="Logline" plain>{program.logline}</Row>
              <Row label="Sinopsis" plain>{program.synopsis}</Row>
              <Row label="Qué falta" plain>{program.whats_needed}</Row>
              <Row label="Estado" plain>{program.status_note}</Row>
            </div>
          </Fold>

          <Fold name="Material" count={materialCount === 0 ? 'Sin material' : `${materialCount} ${materialCount === 1 ? 'elemento' : 'elementos'}`}>
            <div className="cr-block">
              <Row label="Drive" plain>
                {driveUrl ? <a href={driveUrl} target="_blank" rel="noopener noreferrer">Abrir carpeta ↗</a> : null}
              </Row>
              <Row label="Ya existe" plain>{program.existing_materials}</Row>
            </div>
            {materialCount === 0 && <p className="cr-note" style={{ margin: 0 }}>Todavía no hay ligas ni materiales registrados.</p>}
          </Fold>
        </div>

        <div className="cr-sig">SIPROFILM · {org?.name || 'Proyecto'}</div>
      </main>
    </div>
  )
}
