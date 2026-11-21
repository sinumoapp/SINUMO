import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Minus, Plus } from 'lucide-react'
import { easyOnboardingFields } from '../../state/onboarding'
import '../../styles/easy.css'
import '../../styles/initial-mode.css'

const questions = [
  '¿Cuántos cigarros fumas al día?',
  '¿Hace cuántos años fumas?',
  '¿Cuánto cuesta tu cajetilla?',
  '¿Cuántos cigarros trae tu cajetilla?',
]
const currency = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' })

export default function EasyOnboarding({ state, dispatch, onMode }) {
  return <EasyQuestion key={state.easyStep} state={state} dispatch={dispatch} onMode={onMode} />
}

function EasyQuestion({ state, dispatch, onMode }) {
  const { easyStep: step, consumption } = state
  const field = easyOnboardingFields[step]
  const year = new Date().getFullYear()
  const isPrice = field === 'price'
  const isPack = field === 'packSize'
  const isYears = field === 'startYear'
  const increment = isPrice ? 500 : 1
  const maximum = isYears ? year - 1900 : 999999999999
  const minimum = isPrice || isPack ? 1 : 0
  const [value, setValue] = useState(() => {
    if (isPack && !state.consumptionCompleted) return ''
    if (isYears && consumption.startYear) return String(Math.max(0, year - Number(consumption.startYear)))
    return consumption[field] || '0'
  })
  const heading = useRef(null)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    heading.current?.focus()
  }, [])

  const amount = Number(value)
  const valid = /^\d+$/.test(value) && amount >= minimum && amount <= maximum
  const advance = answer => dispatch({ type: 'continueEasyOnboarding', step, value: answer, at: new Date().toISOString() })
  const back = () => step === 0 ? onMode() : dispatch({ type: 'backEasyOnboarding', step })
  const adjust = delta => setValue(current => String(Math.min(maximum, Math.max(0, Number(current) + delta))))

  return <main className="easy-screen initial-easy">
    <div className="easy-shell">
      <header className="initial-easy-nav">
        <button type="button" className="easy-back" onClick={back}><ArrowLeft aria-hidden="true" /> Atrás</button>
        {step > 0 && <button type="button" className="easy-back" onClick={onMode}>Cambiar modalidad</button>}
      </header>
      <p>{isPack ? state.consumptionCompleted ? 'Referencia para tu ahorro' : 'Dato opcional para tu ahorro' : `Pregunta ${step + 1} de 3`}</p>
      <h1 ref={heading} tabIndex={-1} id="initial-easy-question">{questions[step]}</h1>
      {isPrice && <p>En pesos chilenos (CLP).</p>}
      {isPack && !state.consumptionCompleted && <p>Si omites este dato, el ahorro quedará sin calcular.</p>}
      <form onSubmit={event => { event.preventDefault(); if (valid) advance(value) }}>
        <div className="easy-counter initial-easy-counter">
          {isPack
            ? <input type="text" inputMode="numeric" aria-labelledby="initial-easy-question" value={value} maxLength={12} onChange={event => setValue(event.target.value.replace(/\D/g, ''))} />
            : <output aria-live="polite">{isPrice ? currency.format(amount) : amount}</output>}
          <button type="button" disabled={amount === 0} onClick={() => adjust(-increment)} aria-label={isPrice ? 'Restar 500 pesos' : 'Restar uno'}><Minus aria-hidden="true" />{isPrice ? '$500' : '1'}</button>
          <button type="button" disabled={amount >= maximum} onClick={() => adjust(increment)} aria-label={isPrice ? 'Sumar 500 pesos' : 'Sumar uno'}><Plus aria-hidden="true" />{isPrice ? '$500' : '1'}</button>
        </div>
        <button type="submit" className="easy-primary" disabled={!valid}>{isPack ? 'Empezar a usar SINUMO Fácil' : 'Continuar'}</button>
        {isPack && !state.consumptionCompleted && <button type="button" className="easy-back" onClick={() => advance('')}>Continuar sin este dato</button>}
      </form>
    </div>
  </main>
}
