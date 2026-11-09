import { useEffect, useRef, useState } from 'react'
import { Clock } from 'lucide-react'
import AnimatedDialog from '../AnimatedDialog'

const pad = value => String(value).padStart(2, '0')
const outerHours = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const innerHours = [0, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]
const minutes = Array.from({ length: 12 }, (_, index) => index * 5)

function ClockDialog({ value, openerRef, onDismiss, onConfirm }) {
  const [initial] = useState(() => {
    const now = new Date()
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(value ?? '') ? value.split(':').map(Number) : [now.getHours(), now.getMinutes()]
  })
  const [hour, setHour] = useState(initial[0])
  const [minute, setMinute] = useState(Math.floor(initial[1] / 5) * 5)
  const [step, setStep] = useState('hour')
  const [hourChosen, setHourChosen] = useState(false)
  const [minuteChosen, setMinuteChosen] = useState(false)
  const dial = useRef(null)
  useEffect(() => { dial.current?.querySelector('[aria-checked="true"]')?.focus({ preventScroll: true }) }, [step])
  const selected = step === 'hour' ? hour : minute
  const options = step === 'hour' ? [...outerHours, ...innerHours] : minutes
  const angle = step === 'hour' ? (hour % 12) * 30 : minute * 6
  const radius = step === 'hour' && (hour === 0 || hour > 12) ? 27 : 42
  const keyboard = event => {
    const current = Number(event.target.dataset.value)
    if (!Number.isFinite(current)) return
    const count = step === 'hour' ? 24 : 12, index = step === 'hour' ? current : current / 5
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : ['ArrowRight', 'ArrowDown'].includes(event.key) ? (index + 1) % count : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? (index + count - 1) % count : null
    if (next === null) return
    event.preventDefault()
    dial.current.querySelector(`[data-value="${step === 'hour' ? next : next * 5}"]`)?.focus()
  }
  return <AnimatedDialog className="clock-dialog" labelledBy="clock-title" describedBy="clock-help clock-keyboard-help" openerRef={openerRef} onDismiss={onDismiss} initialFocus=".clock-current-hour">
    {({ close }) => <div className="clock-surface">
      <header><h2 id="clock-title">Hora del registro</h2><button type="button" className="record-close" aria-label="Cerrar reloj sin guardar" onClick={() => close()}>×</button></header>
      <div className="clock-display"><button type="button" className="clock-current-hour" aria-label={`Elegir hora. ${pad(hour)} horas, formato de 24 horas`} aria-pressed={step === 'hour'} onClick={() => setStep('hour')}>{pad(hour)}</button><span>:</span><button type="button" aria-label={`Elegir minutos. ${pad(minute)} minutos`} aria-pressed={step === 'minute'} onClick={() => setStep('minute')}>{pad(minute)}</button></div>
      <p id="clock-help">Formato de 24 horas. Elige la hora y después los minutos, en intervalos de 5.</p>
      <p id="clock-keyboard-help" className="home-sr-only">Usa las flechas para moverte por los números y Enter o Espacio para elegir.</p>
      <p className="clock-step" aria-live="polite">{step === 'hour' ? 'Selecciona la hora' : 'Selecciona los minutos'}</p>
      <div ref={dial} className="clock-dial" role="radiogroup" aria-label={step === 'hour' ? 'Horas de 0 a 23' : 'Minutos en intervalos de cinco'} onKeyDown={keyboard}>
        <span className="clock-hand" style={{ height: `${radius}%`, transform: `rotate(${angle}deg)` }} aria-hidden="true" /><span className="clock-center" aria-hidden="true" />
        {options.map((number, index) => {
          const position = index % 12, distance = step === 'hour' && index >= 12 ? 27 : 42
          const radians = position * Math.PI / 6
          return <button key={`${step}-${number}`} type="button" role="radio" aria-checked={selected === number} aria-label={`${pad(number)} ${step === 'hour' ? 'horas' : 'minutos'}`} data-value={number} tabIndex={selected === number ? 0 : -1} className={`clock-number${distance === 27 ? ' clock-number--inner' : ''}`} style={{ left: `${50 + Math.sin(radians) * distance}%`, top: `${50 - Math.cos(radians) * distance}%` }} onClick={() => {
            if (step === 'hour') { setHour(number); setHourChosen(true); setMinuteChosen(false); setStep('minute') }
            else { setMinute(number); setMinuteChosen(true) }
          }}>{pad(number)}</button>
        })}
      </div>
      <div className="clock-actions"><button type="button" onClick={() => close()}>Cancelar</button><button type="button" disabled={!hourChosen || !minuteChosen} onClick={() => close(() => onConfirm(`${pad(hour)}:${pad(minute)}`))}>CONFIRMAR HORA</button></div>
    </div>}
  </AnimatedDialog>
}

export default function AnalogTimePicker({ value, onChange, disabled }) {
  const [open, setOpen] = useState(false)
  const opener = useRef(null)
  return <div className="record-time-field">
    <span id="record-time-label">Hora del registro (opcional)</span>
    <button ref={opener} type="button" className="record-time-trigger" disabled={disabled} aria-haspopup="dialog" aria-expanded={open} aria-labelledby="record-time-label record-time-value" onClick={() => setOpen(true)}><Clock aria-hidden="true" size={24} /><span id="record-time-value">{value || 'Elegir hora'}</span></button>
    <small>Es una hora asociada al total diario, no la hora de cada cigarrillo.</small>
    {value && <button type="button" className="record-time-clear" disabled={disabled} onClick={() => onChange('')}>Quitar hora</button>}
    {open && <ClockDialog value={value} openerRef={opener} onDismiss={() => setOpen(false)} onConfirm={time => { onChange(time); setOpen(false) }} />}
  </div>
}
