import { createContext, useContext, useMemo, useState } from 'react'
import { DayButton, DayPicker } from 'react-day-picker'
import { es } from 'react-day-picker/locale'
import { emotionCalendarMonth, emotionCalendarDay } from '../../state/emotionCalendar'
import { getEmotion } from '../../data/emotions'
import { triggers } from '../../state/tracking'
import { formatDateOnly, parseDateOnly, serializeDateOnly } from '../../utils/dateOnly'
import HomeIcon from './HomeIcon'
import HomeWidgetEntry from './HomeWidgetEntry'
import 'react-day-picker/style.css'
import '../../styles/consumption-calendar.css'

const CalendarContext = createContext(null)
const validTime = value => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
const uniqueEmotions = day => [...new Set(day.emotions.map(item => item.emotionId))].map(getEmotion)

function ConsumptionDayButton(props) {
  const { days, mode } = useContext(CalendarContext)
  const date = serializeDateOnly(props.day.date)
  const day = days.get(date)
  const emotions = day ? uniqueEmotions(day) : []
  const total = day?.total
  const summary = day?.hasDailyRecord ? `${total} ${total === 1 ? 'cigarrillo confirmado' : 'cigarrillos confirmados'}` : day?.hasEpisodes ? 'Episodios registrados, sin total diario confirmado' : day?.status === 'pending' ? 'Pendiente de confirmación' : 'Sin registro'
  const showEmotions = mode !== 'consumption'
  return <DayButton {...props} data-date={date} aria-label={`${formatDateOnly(date)}. ${summary}. ${emotions.length ? emotions.map(item => item.label).join(', ') : 'Sin emoción registrada'}`} style={showEmotions && emotions[0] ? { '--day-emotion': emotions[0].color } : undefined}>
    <span className="consumption-day-number">{props.day.date.getDate()}</span>
    <span className="consumption-day-content" aria-hidden="true">
      {mode !== 'emotions' && <span className="consumption-day-total">{total ?? '—'}</span>}
      {showEmotions && <span className="consumption-day-emotions">{emotions.slice(0, 2).map(emotion => <span className="consumption-emotion-icon" key={emotion.id} style={{ '--symbol-emotion': emotion.color }}><HomeIcon name={emotion.icon} /></span>)}{emotions.length > 2 && <span>+{emotions.length - 2}</span>}{!emotions.length && mode === 'emotions' && '—'}</span>}
    </span>
  </DayButton>
}

function StoredContext({ record }) {
  const trigger = triggers.find(([id]) => id === record.trigger)?.[1]
  return <>{validTime(record.time) && <p>Hora del registro: <strong>{record.time}</strong></p>}{trigger && <p>Desencadenante registrado: <strong>{trigger}</strong>{record.trigger === 'other' && record.triggerNote && <span> · {record.triggerNote}</span>}</p>}</>
}

function DayDetail({ day }) {
  return <section className="home-card consumption-day-detail" aria-labelledby="consumption-selected-date" aria-live="polite">
    <h2 id="consumption-selected-date">{formatDateOnly(day.date)}</h2>
    {day.hasDailyRecord ? <><p className="consumption-detail-total"><strong>{day.total}</strong> {day.total === 1 ? 'cigarrillo' : 'cigarrillos'} · Confirmado</p><StoredContext record={day.record} /></> : <p>{day.hasEpisodes ? 'Sin total diario confirmado.' : day.status === 'pending' ? 'Pendiente de confirmación' : 'Sin registro'}</p>}
    {day.emotions.length ? <ul className="consumption-detail-emotions">{day.emotions.map((item, index) => {
      const emotion = getEmotion(item.emotionId)
      return <li key={index} style={{ '--day-emotion': emotion.color }}><HomeIcon name={emotion.icon} /><div><strong>{emotion.label}</strong><span>{item.scope === 'episode' ? 'Emoción de un episodio' : 'Emoción general del día'}{validTime(item.time) ? ` · ${item.time}` : ''}</span></div></li>
    })}</ul> : day.hasDailyRecord && <p>Sin emoción registrada.</p>}
    {day.hasEpisodes && <div className="consumption-episodes"><h3>Episodios registrados</h3><ul>{day.episodes.map((episode, index) => <li key={episode.id ?? index}>{episode.total} {episode.total === 1 ? 'cigarrillo' : 'cigarrillos'}<StoredContext record={episode} /></li>)}</ul></div>}
  </section>
}

export default function ConsumptionCalendar({ data, today }) {
  const [month, setMonth] = useState(() => parseDateOnly(`${today.slice(0, 7)}-01`))
  const [selected, setSelected] = useState(() => parseDateOnly(today))
  const [mode, setMode] = useState('both')
  const monthKey = serializeDateOnly(month)
  const rows = useMemo(() => emotionCalendarMonth(data, monthKey, today), [data, monthKey, today])
  const days = useMemo(() => new Map(rows.map(day => [day.date, day])), [rows])
  const selectedKey = serializeDateOnly(selected)
  const detail = days.get(selectedKey) ?? emotionCalendarDay(data.records, selectedKey, data.episodes ?? [], { start: data.metadata?.trackingStartedOn, today })
  return <div className="consumption-calendar-view">
    <HomeWidgetEntry order={0}><section className="home-card consumption-calendar-card" aria-label="Calendario mensual de consumo y emociones">
      <h2>Mi calendario</h2>
      <div className="progress-period consumption-calendar-modes" role="group" aria-label="Mostrar en el calendario">{[['consumption', 'Consumo'], ['emotions', 'Emociones'], ['both', 'Ambos']].map(([key, label]) => <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}>{label}</button>)}</div>
      <CalendarContext value={{ days, mode }}><DayPicker className="consumption-calendar" mode="single" required selected={selected} onSelect={date => { if (date) setSelected(date) }} month={month} onMonthChange={setMonth} locale={es} weekStartsOn={1} navLayout="around" fixedWeeks noonSafe animate
        today={parseDateOnly(today)} endMonth={parseDateOnly(today)} disabled={{ after: parseDateOnly(today) }} components={{ DayButton: ConsumptionDayButton }} /></CalendarContext>
      <p className="consumption-calendar-hint">0: consumo confirmado en cero. —: sin datos confirmados.</p>
    </section></HomeWidgetEntry>
    <HomeWidgetEntry order={1}><div key={selectedKey} className="consumption-detail-entry"><DayDetail day={detail} /></div></HomeWidgetEntry>
  </div>
}
