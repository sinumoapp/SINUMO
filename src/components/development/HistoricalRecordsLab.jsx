import { useState } from 'react'
import SinumoDatePicker from '../SinumoDatePicker'
import { emotions } from '../../data/emotions'
import { serializeDateOnly } from '../../utils/dateOnly'
import { createHistoricalRecord, generateHistoricalRecords } from './historicalRecords'

export default function HistoricalRecordsLab({ value, onChange }) {
  const today = serializeDateOnly(new Date())
  const [date, setDate] = useState(today)
  const [total, setTotal] = useState('0')
  const [time, setTime] = useState('')
  const [emotionIds, setEmotionIds] = useState([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const create = event => {
    event.preventDefault(); setError('')
    try {
      const record = createHistoricalRecord({ date, total, time, emotionIds })
      onChange(previous => ({ ...previous, records: [...previous.records.filter(item => item.date !== date), record].sort((a, b) => a.date.localeCompare(b.date)) }))
      setMessage('Registro ficticio creado. Solo está disponible en la vista simulada.')
    } catch (failure) { setError(failure.message) }
  }
  const generate = days => {
    const records = generateHistoricalRecords(days)
    onChange(previous => ({ ...previous, records }))
    setError(''); setMessage(`Conjunto ficticio de ${days} días generado, con días sin registro.`)
  }
  return <section className="historical-records-lab" aria-labelledby="historical-lab-title">
    <h3 id="historical-lab-title">LABORATORIO DE REGISTROS HISTÓRICOS</h3>
    <p>Datos ficticios en memoria. Cada generación reemplaza solo el conjunto simulado; se descarta al recargar.</p>
    <label className="historical-preview-toggle"><input type="checkbox" checked={value.enabled} onChange={event => onChange(previous => ({ ...previous, enabled: event.target.checked }))} />Vista previa con datos simulados</label>
    <p>{value.records.length} registros ficticios. {value.enabled ? 'Gráficos usa solo este conjunto.' : 'Gráficos muestra los datos reales.'}</p>
    <form onSubmit={create}>
      <SinumoDatePicker id="historical-date" label="Fecha del registro ficticio" calendarLabel="Elegir fecha del registro" value={date} onChange={setDate} max={today} clearable={false} requiredSelection />
      <label htmlFor="historical-total">Cantidad de cigarrillos</label><input id="historical-total" type="number" min="0" step="1" required value={total} onChange={event => setTotal(event.target.value)} />
      <fieldset><legend>Emociones generales del día (opcional)</legend>{emotions.map(emotion => <label key={emotion.id}><input type="checkbox" checked={emotionIds.includes(emotion.id)} onChange={event => setEmotionIds(previous => event.target.checked ? [...previous, emotion.id] : previous.filter(id => id !== emotion.id))} />{emotion.label}</label>)}</fieldset>
      <label htmlFor="historical-time">Hora opcional</label><input id="historical-time" type="time" value={time} onChange={event => setTime(event.target.value)} />
      <button type="submit">Crear registro de prueba</button>
    </form>
    <button type="button" onClick={() => generate(7)}>Generar 7 días de prueba</button>
    <button type="button" onClick={() => generate(30)}>Generar 30 días de prueba</button>
    <button type="button" onClick={() => { onChange({ records: [], enabled: false }); setError(''); setMessage('Registros ficticios borrados. Gráficos muestra los datos reales.') }}>Borrar registros de prueba</button>
    {error && <p role="alert">{error}</p>}<p role="status">{message}</p>
  </section>
}
