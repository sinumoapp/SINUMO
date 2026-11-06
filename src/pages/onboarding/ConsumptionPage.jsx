import { useRef, useState } from 'react'
import Button from '../../components/Button'
import Choices from '../../components/onboarding/Choices'
import SinumoDatePicker from '../../components/SinumoDatePicker'
import SupportMessage from '../../components/onboarding/SupportMessage'
import { consumptionErrors, isConsumptionValid, localDateString } from '../../state/onboarding'
import { isAllowedDateOnly } from '../../utils/dateOnly'

function NumberField({ field, label, value, onChange, error, min, hint, prefix }) {
  const id = `consumption-${field}`
  return <div className="onboarding-panel field-card">
    <label htmlFor={id}>{label} *</label>
    <div className="number-with-prefix">{prefix && <span aria-hidden="true">{prefix}</span>}
      <input id={id} type="number" inputMode="numeric" min={min} step="1" required value={value}
        aria-invalid={Boolean(value && error)} aria-describedby={`${id}-hint${value && error ? ` ${id}-error` : ''}`} onChange={event => onChange(field, event.target.value)} />
    </div>
    <small id={`${id}-hint`}>{hint}</small>
    {value && error && <small className="field-error" id={`${id}-error`}>{error}</small>}
  </div>
}

export default function ConsumptionPage({ values, dispatch }) {
  const [showSupport, setShowSupport] = useState(false)
  const supportSeen = useRef(false)
  const dateTrigger = useRef(null)
  const now = new Date()
  const currentYear = now.getFullYear()
  const errors = consumptionErrors(values, now)
  const change = (field, value) => dispatch({ type: 'consumption', field, value })
  const changeDate = value => {
    change('quitDate', value)
    if (!value) setShowSupport(false)
    if (values.stopped === 'yes' && isAllowedDateOnly(value, localDateString(now)) && !supportSeen.current) {
      supportSeen.current = true
      setShowSupport(true)
    }
  }
  return <>
    <h1 tabIndex={-1}>Tu consumo</h1>
    <p className="onboarding-subtitle">Estos datos nos permitirán personalizar tu experiencia y calcular tu progreso.</p>
    <p className="onboarding-note">Los campos con * son obligatorios. Usa datos ficticios para probar este prototipo.</p>
    <form className="onboarding-form" onSubmit={event => { event.preventDefault(); dispatch({ type: 'completeConsumption' }) }}>
      <NumberField field="daily" label="Cigarrillos al día" value={values.daily} min="0" error={errors.daily} onChange={change} hint="Indica tu consumo diario habitual. Puedes ingresar 0 si corresponde." />
      <NumberField field="price" label="Precio de la cajetilla en pesos chilenos" value={values.price} min="1" error={errors.price} prefix="$" onChange={change} hint="Por ejemplo: 4500, 5000 o 6500." />
      <NumberField field="packSize" label="Cigarrillos por cajetilla" value={values.packSize} min="1" error={errors.packSize} onChange={change} hint="Puedes modificar la cantidad inicial de 20." />
      <div className="onboarding-panel field-card">
        <label htmlFor="start-year">Año de inicio del consumo *</label>
        <select id="start-year" value={values.startYear} required onChange={event => change('startYear', event.target.value)}>
          <option value="">Selecciona un año</option>
          {Array.from({ length: currentYear - 1900 + 1 }, (_, index) => currentYear - index).map(year => <option key={year} value={year}>{year}</option>)}
        </select>
      </div>
      <Choices name="stopped" legend="¿Ya dejaste de fumar? (opcional)" required={false} options={[[ 'yes', 'Sí' ], [ 'no', 'No' ]]} value={values.stopped} onChange={value => { if (value !== 'yes') setShowSupport(false); change('stopped', value) }} />
      {values.stopped === 'yes' && <div className="onboarding-panel field-card">
        <SinumoDatePicker animated id="quit-date" label="¿Cuándo fue tu último día de consumo? (opcional)" value={values.quitDate} max={localDateString(now)}
          invalid={Boolean(errors.quitDate)} describedBy={`quit-date-hint${errors.quitDate ? ' quit-date-error' : ''}`} onChange={changeDate} triggerRef={dateTrigger} />
        <small id="quit-date-hint">Puedes dejarla vacía e incorporarla o modificarla posteriormente.</small>
        {errors.quitDate && <small className="field-error" id="quit-date-error">{errors.quitDate}</small>}
        {showSupport && isAllowedDateOnly(values.quitDate, localDateString(now)) && <SupportMessage onDismiss={() => { setShowSupport(false); dateTrigger.current?.focus() }} />}
      </div>}
      <Button type="submit" disabled={!isConsumptionValid(values, now)}>Continuar</Button>
    </form>
  </>
}
