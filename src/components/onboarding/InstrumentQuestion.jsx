import DiscreteSlider from './DiscreteSlider'

export default function InstrumentQuestion({ question, index, value, onChange }) {
  const id = `question-${question.id}`
  const isSlider = question.control === 'slider'
  return <section className="instrument-question" aria-labelledby={`${id}-title`}>
    <span className="instrument-question-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
    <h2 id={`${id}-title`}><span className="instrument-sr-only">Pregunta {index + 1}. </span>{question.text}</h2>
    <div className="instrument-question-divider" aria-hidden="true" />
    {isSlider ? <DiscreteSlider id={id} options={question.options} value={value} onChange={onChange} />
      : <div className={`instrument-options${question.control === 'yesNo' ? ' instrument-options--yes-no' : ''}`} role="radiogroup" aria-labelledby={`${id}-title`}>
      {question.options.map(option => <label key={option.value} className={`instrument-option${question.control === 'yesNo' ? ` instrument-option--${option.value}` : ''}`}>
        <input type="radio" name={id} value={option.value} checked={value === String(option.value)} required onChange={() => onChange(String(option.value))} />
        <span>
          {question.control === 'yesNo' && <svg className="instrument-option-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {option.value === 'yes' ? <path d="m5 12 4 4L19 6" /> : <path d="m6 6 12 12M18 6 6 18" />}
          </svg>}
          <span>{option.label}</span><span className="instrument-option-status" aria-hidden="true">{value === String(option.value) ? '●' : ''}</span>
        </span>
      </label>)}
    </div>}
  </section>
}
