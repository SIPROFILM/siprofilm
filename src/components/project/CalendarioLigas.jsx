import { useState } from 'react'

/**
 * Llevar las fechas del proyecto al calendario de cada quien.
 * Es una suscripción: se agrega una vez y después se actualiza sola
 * (Google revisa cambios más o menos una vez al día).
 * Necesita la columna programs.cal_token (SQL 020); si no existe, no se muestra.
 */
export default function CalendarioLigas({ program }) {
  const [copiada, setCopiada] = useState(false)
  if (!program?.cal_token) return null

  const https  = `${window.location.origin}/api/calendario?p=${program.id}&t=${program.cal_token}`
  const webcal = https.replace(/^https?:/, 'webcal:')
  const google = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`

  async function copiar() {
    try {
      await navigator.clipboard.writeText(https)
      setCopiada(true)
      setTimeout(() => setCopiada(false), 2500)
    } catch (_) {
      window.prompt('Copia esta liga:', https)
    }
  }

  return (
    <div className="cr-calsync">
      <span className="lb">Llevar a mi calendario</span>
      <a href={google} target="_blank" rel="noopener noreferrer">Google Calendar ↗</a>
      <a href={webcal}>Apple u Outlook</a>
      <button type="button" onClick={copiar}>{copiada ? 'Liga copiada' : 'Copiar liga'}</button>
      <small>Se agrega una vez y se actualiza sola. Google tarda hasta un día en mostrar cambios.</small>
    </div>
  )
}
