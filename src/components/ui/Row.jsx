/* Fila de créditos: etiqueta pequeña alineada a la derecha y valor al lado.
   No se dibuja si no hay valor. */
export default function Row({ label, children, plain = false }) {
  if (children === null || children === undefined || children === '' || children === false) return null
  return (
    <div className="cr-row">
      <div className="cr-l">{label}</div>
      <div className={plain ? 'cr-v plain' : 'cr-v'}>{children}</div>
    </div>
  )
}
