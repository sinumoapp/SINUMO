export default function Choices({ name, legend, options, value = '', onChange, required = true }) {
  return <fieldset className="onboarding-choices">
    <legend>{legend}{required && <span aria-hidden="true"> *</span>}</legend>
    {options.map(([id, label]) => <label className="choice" key={id}>
      <input type="radio" name={name} value={id} checked={value === id} required={required} onChange={() => onChange(id)} />
      <span>{label}</span>
    </label>)}
  </fieldset>
}
