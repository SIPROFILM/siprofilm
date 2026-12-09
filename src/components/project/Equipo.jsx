import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

/* Qué puede hacer cada quien dentro del proyecto. */
const ROLES = {
  producer:     'Produce · edita todo',
  collaborator: 'Colabora · estados y ligas',
  viewer:       'Solo ve',
}
const rolLabel = r => ROLES[r] || (r === 'admin' ? 'Administra' : r)

/* Equipo del proyecto: quién más puede entrar a esta página y con qué permiso.
   La persona necesita tener ya su cuenta de SIPROFILM. */
export default function Equipo({ programId, programName, onCount, canManage = false }) {
  const [members, setMembers] = useState(null)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('collaborator')
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)
  const [quitar, setQuitar] = useState('')

  async function load() {
    const { data } = await supabase.from('program_members')
      .select('id, user_id, role, created_at').eq('program_id', programId).order('created_at')
    const rows = data || []
    let perfiles = []
    if (rows.length) {
      const res = await supabase.from('user_profiles').select('user_id, email, full_name').in('user_id', rows.map(r => r.user_id))
      perfiles = res.data || []
    }
    const por = Object.fromEntries(perfiles.map(p => [p.user_id, p]))
    const list = rows.map(r => ({ ...r, email: por[r.user_id]?.email || '', nombre: por[r.user_id]?.full_name || '' }))
    setMembers(list)
    onCount?.(list.length)
  }
  useEffect(() => { load() }, [programId])

  async function agregar(e) {
    e.preventDefault()
    setMsg('')
    const correo = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(correo)) return setMsg('Escribe el correo completo de la persona.')
    setSaving(true)
    const { data: userId, error: rpcErr } = await supabase.rpc('get_user_id_by_email', { p_email: correo })
    if (rpcErr) { setSaving(false); return setMsg('No se pudo buscar ese correo. Intenta de nuevo.') }
    if (!userId) { setSaving(false); return setMsg('Esa persona todavía no tiene cuenta en SIPROFILM. Primero hay que crearle una.') }
    const { error } = await supabase.from('program_members').insert({ program_id: programId, user_id: userId, role })
    setSaving(false)
    if (error) return setMsg(error.code === '23505' ? 'Esa persona ya está en el equipo.' : 'No se pudo agregar. Intenta de nuevo.')
    setEmail('')
    load()
  }

  async function cambiarRol(m, nuevo) {
    setMembers(list => list.map(x => (x.id === m.id ? { ...x, role: nuevo } : x)))
    const { error } = await supabase.from('program_members').update({ role: nuevo }).eq('id', m.id)
    if (error) load()
  }

  async function quitarMiembro(m) {
    if (quitar !== m.id) return setQuitar(m.id)
    setQuitar('')
    await supabase.from('program_members').delete().eq('id', m.id)
    load()
  }

  if (members === null) return <p className="cr-note" style={{ margin: 0 }}>Cargando…</p>
  return (
    <div>
      {members.length === 0 && (
        <p className="cr-note" style={{ margin: '0 0 10px' }}>
          {canManage ? `Por ahora solo tú ves ${programName}.` : 'Todavía no hay integrantes registrados.'}
        </p>
      )}
      {members.map(m => (
        <div className="cr-ap cr-eq" key={m.id}>
          <span className="n">{m.nombre || m.email || 'Persona sin correo visible'}{m.nombre && m.email ? <small>{m.email}</small> : null}</span>
          <span className="r">
            {canManage ? (
              <select value={ROLES[m.role] ? m.role : ''} onChange={e => cambiarRol(m, e.target.value)} aria-label={`Permiso de ${m.email}`}>
                {!ROLES[m.role] && <option value="">{rolLabel(m.role)}</option>}
                {Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            ) : <span className="cr-soft" style={{ fontSize: 10.5, letterSpacing: '.08em', textTransform: 'uppercase' }}>{rolLabel(m.role)}</span>}
          </span>
          <span className="go">
            {canManage && (
              <button type="button" onClick={() => quitarMiembro(m)} onBlur={() => setQuitar('')}>
                {quitar === m.id ? '¿Segura? Quitar' : 'Quitar'}
              </button>
            )}
          </span>
        </div>
      ))}

      {canManage && (
      <form className="cr-apnew cr-eqnew" onSubmit={agregar}>
        <input type="email" value={email} placeholder="Correo de la persona" aria-label="Correo de la persona"
               onChange={e => { setEmail(e.target.value); setMsg('') }} />
        <select value={role} onChange={e => setRole(e.target.value)} aria-label="Permiso">
          {Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <span className="cr-add" style={{ margin: 0 }}>
          <button type="submit" disabled={saving}>{saving ? 'Agregando…' : '+ Agregar al equipo'}</button>
        </span>
        {msg && <small role="alert">{msg}</small>}
      </form>
      )}
    </div>
  )
}
