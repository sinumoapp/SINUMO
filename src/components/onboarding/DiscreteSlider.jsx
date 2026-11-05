export default function DiscreteSlider({ id, options, value, onChange }) {
  const selectedIndex = options.findIndex(option => String(option.value) === value)
  const selected = options[selectedIndex]
  const choose = index => onChange(String(options[index].value))
  const handlePendingKey = event => {
    if (selected) return
    const positions = { Home: 0, End: options.length - 1, ArrowLeft: 0, ArrowDown: 0, ArrowRight: 1, ArrowUp: 1, ' ': 0, Enter: 0 }
    if (Object.hasOwn(positions, event.key)) {
      event.preventDefault()
      choose(Math.min(positions[event.key], options.length - 1))
    }
  }

  return <div className="discrete-slider">
    <span className="instrument-sr-only" id={`${id}-help`}>Arrastra o toca un punto para elegir. Con el teclado, usa las flechas, Inicio o Fin. Cada punto corresponde a una alternativa.</span>
    <div className="discrete-slider-control" style={{ '--slider-progress': selectedIndex < 0 ? 0 : selectedIndex / (options.length - 1) }}>
      <div className="discrete-slider-rail" aria-hidden="true">
        <span className="discrete-slider-progress" />
        {options.map((option, index) => <span key={option.value} className={`discrete-slider-point${index === selectedIndex ? ' is-selected' : ''}`}
          style={{ left: `${index / (options.length - 1) * 100}%` }} />)}
      </div>
      <input className="discrete-slider-input" type="range" min="0" max={options.length - 1} step="1"
        value={selectedIndex < 0 ? 0 : selectedIndex} aria-labelledby={`${id}-title`} aria-describedby={`${id}-help`}
        aria-valuetext={selected?.label ?? 'Sin responder: selecciona una respuesta'}
        onChange={event => choose(Number(event.target.value))}
        onPointerUp={event => { if (!selected) choose(Number(event.currentTarget.value)) }} onKeyDown={handlePendingKey} />
    </div>
    <div className="discrete-slider-labels" style={{ '--slider-stops': options.length }} aria-hidden="true">
      {options.map(option => <span key={option.value}>{option.label}</span>)}
    </div>
    <output className={`slider-answer${selected ? ' is-selected' : ''}`} aria-live="polite">{selected?.label ?? 'Selecciona una respuesta'}</output>
  </div>
}
