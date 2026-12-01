/* Opciones tipo ficha: [ ] una, [×] elegida. multiple permite marcar varias. */
export default function Choice({ name, options, value, onChange, multiple = false }) {
  const isOn = v => (multiple ? (value || []).includes(v) : value === v)
  function toggle(v) {
    if (!multiple) return onChange(v)
    const set = new Set(value || [])
    set.has(v) ? set.delete(v) : set.add(v)
    onChange([...set])
  }
  return (
    <div className="cr-opts" role={multiple ? 'group' : 'radiogroup'}>
      {options.map(o => (
        <label className="cr-opt" key={o.value}>
          <input
            type={multiple ? 'checkbox' : 'radio'}
            name={name}
            checked={isOn(o.value)}
            onChange={() => toggle(o.value)}
          />
          <span><i aria-hidden="true" /><b>{o.label}</b></span>
        </label>
      ))}
    </div>
  )
}
