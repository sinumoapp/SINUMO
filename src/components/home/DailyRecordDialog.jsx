import { useEffect, useRef, useState } from 'react'
import AnimatedDialog from '../AnimatedDialog'
import SinumoDatePicker from '../SinumoDatePicker'
import { formatDateOnly } from '../../utils/dateOnly'
import { recordErrors } from '../../state/tracking'
import { dailyRecordsByDate } from '../../state/progress'
import { getEmotion } from '../../data/emotions'
import EmotionField from './EmotionField'
import AnalogTimePicker from './AnalogTimePicker'
import '../../styles/record-dialog.css'

function RecordForm({ date, existing, start, today, onSave, close, onDismiss, saveLockRef, onSavingChange, inputRef }) {
  const [values, setValues] = useState(() => ({ date, total: existing ? String(existing.total) : '', time: existing?.time ?? '', emotionId: existing?.emotionId ?? null }))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const errors = recordErrors(values, start, today)
  const valid = Object.keys(errors).length === 0
  const change = (field, value) => setValues(previous => ({ ...previous, [field]: value }))
  const submit = async event => {
    event.preventDefault()
    if (!valid || saveLockRef.current) return
    saveLockRef.current = true; setSaving(true); onSavingChange(true); setError('')
    try {
      const result = await onSave(values, true, { deferCelebrations: true })
      close(() => { onDismiss(); result.present() })
    } catch (failure) {
      saveLockRef.current = false; setSaving(false); onSavingChange(false)
      setError(`No se pudo completar el guardado. ${failure.message}`)
    }
  }
  return <form className="record-form" onSubmit={submit} aria-busy={saving}>
    <p className="record-total-help" id="daily-total-help">Registra el total completo del día. Este valor reemplaza al anterior; puedes confirmar 0 cigarrillos.</p>
    <fieldset disabled={saving}>
      <label htmlFor="daily-total">¿Cuántos cigarrillos fumaste?</label>
      <input ref={inputRef} id="daily-total" type="number" inputMode="numeric" min="0" step="1" required value={values.total} onChange={event => change('total', event.target.value)} aria-describedby="daily-total-help" />
      {values.total !== '' && errors.total && <p className="home-error">{errors.total}</p>}
      {Number(values.total) > 0 && <AnalogTimePicker value={values.time} onChange={time => change('time', time)} disabled={saving} />}
      <EmotionField value={values.emotionId} onChange={emotionId => change('emotionId', emotionId)} disabled={saving} />
    </fieldset>
    {error && <p role="alert" className="home-error">{error}</p>}
    <button type="submit" className="button button--primary record-confirm" disabled={!valid || saving}>{saving ? 'Guardando…' : 'CONFIRMAR REGISTRO'}</button>
  </form>
}

export default function DailyRecordDialog({ records, metadata, today, onSave, openerRef, onDismiss }) {
  const [date, setDate] = useState(today)
  const [saving, setSaving] = useState(false)
  const [editFocus, setEditFocus] = useState(0)
  const saveLockRef = useRef(false), totalInput = useRef(null)
  const byDate = dailyRecordsByDate(records)
  const start = metadata?.trackingStartedOn
  useEffect(() => {
    if (editFocus) { totalInput.current?.focus({ preventScroll: true }); totalInput.current?.scrollIntoView({ block: 'center', behavior: 'instant' }) }
  }, [editFocus])
  return <AnimatedDialog className="record-dialog" labelledBy="record-dialog-title" openerRef={openerRef} initialFocus="#record-dialog-title" onDismiss={onDismiss} canDismiss={() => !saveLockRef.current}>
    {({ close }) => <div className="record-dialog-body">
      <header className="record-dialog-heading"><h1 id="record-dialog-title" tabIndex={-1}>Registrar consumo</h1><button type="button" className="record-close" disabled={saving} aria-label="Cerrar registro sin guardar" onClick={() => close()}>×</button></header>
      {!start ? <p role="status">Preparando el seguimiento. Espera a que termine el guardado inicial.</p> : <>
        <fieldset className="record-date-field" disabled={saving}><SinumoDatePicker id="record-date" label="Fecha del registro" calendarLabel="Elegir fecha del registro" value={date} min={start} max={today} clearable={false} requiredSelection onChange={value => setDate(value || today)} /></fieldset>
        <RecordForm key={date} date={date} existing={byDate.get(date)} start={start} today={today} onSave={onSave} close={close} onDismiss={onDismiss} saveLockRef={saveLockRef} onSavingChange={setSaving} inputRef={totalInput} />
      </>}
      <details className="record-history"><summary>Historial de registros</summary>{!byDate.size ? <p>Aún no tienes registros.</p> : <ul>{[...byDate.values()].sort((a, b) => b.date.localeCompare(a.date)).map(record => <li key={record.date}><div><strong>{formatDateOnly(record.date)}</strong><span>{record.total} cigarrillos · {record.status === 'confirmed' ? 'Confirmado' : 'Pendiente'}</span><span>{getEmotion(record.emotionId)?.label || 'Sin emoción indicada'}</span></div><button type="button" disabled={saving} onClick={() => { setDate(record.date); setEditFocus(value => value + 1) }}>Editar<span className="home-sr-only"> {formatDateOnly(record.date)}</span></button></li>)}</ul>}</details>
    </div>}
  </AnimatedDialog>
}
