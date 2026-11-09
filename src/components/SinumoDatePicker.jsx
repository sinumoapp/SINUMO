import { useEffect, useId, useRef, useState } from 'react'
import { DayPicker } from 'react-day-picker'
import { es } from 'react-day-picker/locale'
import { formatDateOnly, isAllowedDateOnly, parseDateOnly, serializeDateOnly } from '../utils/dateOnly'
import AnimatedDialog from './AnimatedDialog'
import 'react-day-picker/style.css'
import '../styles/date-picker.css'

function CalendarContent({ panelId, selected, end, min, value, requiredSelection, animated, onChoose, onClose }) {
  return <>
    <p id={`${panelId}-hint`} className="sinumo-calendar-hint">Elige mes y año o usa las flechas. Las fechas futuras no están disponibles.</p>
    <DayPicker className="sinumo-calendar" mode="single" selected={selected} onSelect={onChoose} locale={es} required={requiredSelection}
      weekStartsOn={1} captionLayout="dropdown" navLayout="after" autoFocus={!animated} noonSafe
      defaultMonth={selected ?? end} startMonth={parseDateOnly(min) ?? new Date(Math.min(1900, selected?.getFullYear() ?? 1900), 0, 1, 12)}
      endMonth={end} disabled={[{ after: end }, ...(min ? [{ before: parseDateOnly(min) }] : [])]} today={parseDateOnly(serializeDateOnly(new Date()))}
      footer={value && selected ? `Fecha seleccionada: ${formatDateOnly(value)}` : 'Fecha opcional. Puedes dejarla vacía.'} />
    <button className="sinumo-date-action" type="button" onClick={onClose}>Cerrar calendario</button>
  </>
}

export default function SinumoDatePicker({ id, label, value = '', onChange, min, max = serializeDateOnly(new Date()), describedBy, invalid = false, triggerRef, clearable = true, requiredSelection = false, animated = false, calendarLabel = 'Elegir fecha de abandono' }) {
  const [open, setOpen] = useState(false)
  const ownTrigger = useRef(null)
  const button = triggerRef ?? ownTrigger
  const container = useRef(null)
  const panelId = useId()
  const selected = isAllowedDateOnly(value, max) ? parseDateOnly(value) : undefined
  const end = parseDateOnly(max) ?? parseDateOnly(serializeDateOnly(new Date()))

  useEffect(() => {
    if (!open || animated) return
    const closeOutside = event => { if (!container.current?.contains(event.target)) setOpen(false) }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open, animated])

  const close = () => { setOpen(false); if (!animated) button.current?.focus() }
  const choose = date => {
    const next = date ? serializeDateOnly(date) : ''
    if (next && (!isAllowedDateOnly(next, max) || (min && next < min))) return
    onChange(next)
    close()
  }
  const chooseAnimated = (date, closeWindow) => {
    const next = date ? serializeDateOnly(date) : ''
    if (next && (!isAllowedDateOnly(next, max) || (min && next < min))) return
    closeWindow(() => { onChange(next); close() })
  }
  const calendarProps = { panelId, selected, end, min, value, requiredSelection, animated }
  return <div className="sinumo-date-picker" ref={container}
    onKeyDown={event => {
      if (event.key === 'Escape' && open && !animated) { event.preventDefault(); event.stopPropagation(); close() }
    }}
    onBlur={event => { if (!animated && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}>
    <label htmlFor={id}>{label}</label>
    <button ref={button} id={id} type="button" className="sinumo-date-field" aria-expanded={open} aria-controls={panelId}
      aria-describedby={describedBy} aria-invalid={invalid} onClick={() => setOpen(current => !current)}
      onKeyDown={event => { if (event.key === 'ArrowDown' && !open) { event.preventDefault(); setOpen(true) } }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 2v6m10-6v6M3 11h18" /></svg>
      <span>{value ? formatDateOnly(value) || 'Fecha no válida; vuelve a elegir' : 'Selecciona una fecha (opcional)'}</span>
      <span aria-hidden="true">⌄</span>
    </button>
    <input type="hidden" name={id} value={value} />
    {open && (animated ? <AnimatedDialog id={panelId} className="sinumo-calendar-dialog" labelledBy={`${panelId}-title`} describedBy={`${panelId}-hint`} openerRef={button}
      initialFocus=".rdp-selected .rdp-day_button, .rdp-today .rdp-day_button, .rdp-day_button:not(:disabled)" onDismiss={close} dismissOutside>
      {({ close: closeWindow }) => <><h2 id={`${panelId}-title`}>{calendarLabel}</h2><CalendarContent {...calendarProps} onChoose={date => chooseAnimated(date, closeWindow)} onClose={() => closeWindow()} /></>}
    </AnimatedDialog> : <div id={panelId} className="sinumo-calendar-panel" role="region" aria-label={calendarLabel}><CalendarContent {...calendarProps} onChoose={choose} onClose={close} /></div>)}
    {value && clearable && <button className="sinumo-date-action sinumo-date-clear" type="button" onClick={() => choose(undefined)}>Borrar fecha</button>}
  </div>
}
