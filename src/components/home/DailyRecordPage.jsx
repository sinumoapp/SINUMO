import { useEffect, useRef, useState } from 'react'
import Button from '../Button'
import SinumoDatePicker from '../SinumoDatePicker'
import { formatDateOnly } from '../../utils/dateOnly'
import { recordErrors, triggers } from '../../state/tracking'
import { getEmotion } from '../../data/emotions'
import EmotionField from './EmotionField'

function RecordEditor({ date, existing, start, today, onSave, inputRef }) {
  const [values, setValues] = useState(() => ({ date, total: existing ? String(existing.total) : '', time: existing?.time ?? '', trigger: existing?.trigger ?? '', triggerNote: existing?.triggerNote ?? '', emotionId: existing?.emotionId ?? null }))
  const [acknowledged, setAcknowledged] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const saveLock = useRef(false)
  const errors = recordErrors(values, start, today)
  const valid = Object.keys(errors).length === 0
  const change = (field, value) => { setValues(previous => ({ ...previous, [field]: value })); setAcknowledged(false) }
  const save = async confirmed => {
    if (!valid || saveLock.current || (confirmed && !acknowledged)) return
    saveLock.current = true
    setSaving(true); setError('')
    try { await onSave(values, confirmed) } catch (error) { setError(`No se guardó el registro. ${error.message}`) } finally { saveLock.current = false; setSaving(false) }
  }
  return <form className="home-card daily-editor" onSubmit={event => { event.preventDefault(); save(false) }}>
    <p className="home-tag">TOTAL DIARIO EDITABLE</p>
    <p>Este total reemplaza al anterior; no agrega cigarrillos encima de lo ya registrado.</p>
    <label htmlFor="daily-total">{date === today ? '¿Cuántos cigarrillos fumaste hoy?' : '¿Cuántos cigarrillos fumaste ese día?'}</label>
    <input ref={inputRef} id="daily-total" type="number" inputMode="numeric" min="0" step="1" required value={values.total} onChange={event => change('total', event.target.value)} aria-describedby="daily-total-help" />
    <small id="daily-total-help">Puedes confirmar 0 cigarrillos. Incluye todo el consumo de la fecha elegida.</small>
    {values.total !== '' && errors.total && <p className="home-error">{errors.total}</p>}
    {Number(values.total) > 0 && <>
      <label htmlFor="daily-time">¿A qué hora fumaste? (opcional)</label>
      <input id="daily-time" type="time" value={values.time} onChange={event => change('time', event.target.value)} />
      <label htmlFor="daily-trigger">¿Qué provocó las ganas de fumar? (opcional)</label>
      <select id="daily-trigger" value={values.trigger} onChange={event => change('trigger', event.target.value)}><option value="">Sin indicar</option>{triggers.map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select>
      {values.trigger === 'other' && <><label htmlFor="daily-trigger-note">Descripción (opcional)</label><textarea id="daily-trigger-note" maxLength={200} value={values.triggerNote} onChange={event => change('triggerNote', event.target.value)} /></>}
      <small>La hora y el desencadenante no agregan episodios ni cambian el total diario.</small>
    </>}
    <p className="daily-pending">{existing?.status === 'confirmed' ? 'Este día estaba confirmado. Guardarlo pendiente lo excluirá de los indicadores hasta confirmarlo otra vez.' : 'Día pendiente de confirmación. No se incluye en reducción, ahorro ni racha.'}</p>
    <EmotionField value={values.emotionId} onChange={id=>change('emotionId',id)} disabled={saving}/>
    <Button type="submit" variant="easy" disabled={!valid || saving}>{saving ? 'Guardando…' : 'GUARDAR PENDIENTE'}</Button>
    <label className="daily-confirm"><input type="checkbox" checked={acknowledged} onChange={event => setAcknowledged(event.target.checked)} /><span>Revisé el total y confirmo que el consumo de este día está completo.</span></label>
    <Button disabled={!valid || saving || !acknowledged} onClick={() => save(true)}>CONFIRMAR CONSUMO DEL DÍA</Button>
    {errors.date && <p className="home-error">{errors.date}</p>}
    {error && <p role="alert" className="home-error">{error}</p>}
    {existing && <p className="daily-saved" role="status">Guardado: {existing.total} cigarrillos · {existing.status === 'confirmed' ? 'Confirmado' : 'Pendiente'}.</p>}
  </form>
}

export default function DailyRecordPage({ records, metadata, today, onSave }) {
  const [date, setDate] = useState(today)
  const [editFocus, setEditFocus] = useState(0)
  const totalInput = useRef(null)
  useEffect(() => {
    if (editFocus > 0) { totalInput.current?.focus({ preventScroll: true }); totalInput.current?.scrollIntoView({ block: 'center', behavior: 'instant' }) }
  }, [editFocus])
  const existing = records.find(record => record.date === date)
  const start = metadata?.trackingStartedOn
  return <>
    <h1 tabIndex={-1}>Registro de consumo</h1><p>Sin suposiciones: tú eliges qué días registrar y cuándo confirmarlos.</p>
    {!start ? <p role="status">Preparando el seguimiento. Espera a que termine el guardado inicial.</p> : <>
      <div className="home-card daily-date"><SinumoDatePicker id="record-date" label="Fecha del registro" value={date} min={start} max={today} clearable={false} requiredSelection onChange={value => setDate(value || today)} /></div>
      <RecordEditor key={`${date}:${existing?.updatedAt ?? 'new'}`} date={date} existing={existing} start={start} today={today} onSave={onSave} inputRef={totalInput} />
    </>}
    <section className="home-card daily-history"><h2>Historial de registros</h2>
      {!records.length ? <p>Aún no tienes registros. Un día vacío no se considera un día sin fumar.</p> : <ul>{[...records].sort((a, b) => b.date.localeCompare(a.date)).map(record => <li key={record.date}><div><strong>{formatDateOnly(record.date)}</strong><span>{record.total} cigarrillos · {record.status === 'confirmed' ? 'Confirmado' : 'Pendiente'}</span><span>{getEmotion(record.emotionId)?.label || 'Sin emoción indicada'}</span></div><button type="button" onClick={() => { setDate(record.date); setEditFocus(value => value + 1) }}>Editar<span className="home-sr-only"> {formatDateOnly(record.date)}</span></button></li>)}</ul>}
    </section>
  </>
}
