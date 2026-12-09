/* Sección plegada que se abre con un clic */
export default function Fold({ name, count, children, defaultOpen = false, id }) {
  return (
    <details id={id} open={defaultOpen || undefined}>
      <summary>
        <span className="nm">{name}</span>
        {count ? <span className="ct">{count}</span> : null}
      </summary>
      <div className="cr-in">{children}</div>
    </details>
  )
}
