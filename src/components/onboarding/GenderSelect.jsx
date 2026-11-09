import { ChevronDown } from 'lucide-react'
import { genderOptions } from '../../utils/profile'
import '../../styles/gender-select.css'

export default function GenderSelect({ value, onChange, labelledBy }) {
  return <div className="gender-select">
    <select aria-labelledby={labelledBy} value={value ?? ''} onChange={event => onChange(event.target.value)}>
      <option value="" disabled>Selecciona una opción</option>
      {genderOptions.map(([key, label]) => <option key={key} value={key}>{key === 'otro' ? 'Otro' : label}</option>)}
    </select>
    <ChevronDown size={24} strokeWidth={2.4} aria-hidden="true" />
  </div>
}
