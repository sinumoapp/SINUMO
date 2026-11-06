import { useState } from 'react'
import { DayPicker } from 'react-day-picker'
import { es } from 'react-day-picker/locale'
import { getActivities } from '../../services/activities'
import { formatDateOnly, parseDateOnly, serializeDateOnly } from '../../utils/dateOnly'
import 'react-day-picker/style.css'

function EventList({ events, empty }) {
  if (!events.length) return <p className="activities-empty">{empty}</p>
  return <ul className="activities-list">{events.map(event => <li key={event.id}>
    <h3>{event.title}</h3><p>{formatDateOnly(event.date)}{event.startTime && ` · ${event.startTime}${event.endTime ? `–${event.endTime}` : ''}`}</p>
    {event.location && <p>{event.location}</p>}{event.description && <p>{event.description}</p>}{event.type && <span className="home-tag">{event.type}</span>}
  </li>)}</ul>
}

export default function ActivitiesCalendar({ today, activities }) {
  const [events] = useState(() => activities ?? getActivities())
  const [selected, setSelected] = useState(() => parseDateOnly(today))
  const [month, setMonth] = useState(() => parseDateOnly(today))
  const selectedKey = serializeDateOnly(selected)
  const dates = events.map(event => parseDateOnly(event.date))
  return <section className="activities-page">
    <header><h1 tabIndex={-1}>CALENDARIO</h1><p>Conoce las próximas actividades de La Junta sin Humo.</p></header>
    <div className="home-card activities-month">
      <DayPicker className="sinumo-calendar" mode="single" required locale={es} weekStartsOn={1} navLayout="around" selected={selected} onSelect={setSelected}
        month={month} onMonthChange={setMonth} modifiers={{ activity: dates }} modifiersClassNames={{ activity: 'activities-has-event' }}
        labels={{ labelDayButton: (date, modifiers) => {
          const count = events.filter(event => event.date === serializeDateOnly(date)).length
          return `${formatDateOnly(serializeDateOnly(date))}${modifiers.today ? ', hoy' : ''}${modifiers.selected ? ', seleccionado' : ''}${count ? `, ${count} ${count === 1 ? 'actividad' : 'actividades'}` : ''}`
        } }}
        footer={`Fecha seleccionada: ${formatDateOnly(selectedKey)}`} />
      <p className="activities-legend"><span aria-hidden="true" /> Día con actividades</p>
    </div>
    <section className="home-card" aria-labelledby="selected-activities-title"><h2 id="selected-activities-title">{formatDateOnly(selectedKey)}</h2>
      <EventList events={events.filter(event => event.date === selectedKey)} empty="No hay actividades programadas para esta fecha." />
    </section>
    <section className="home-card"><h2>Próximas actividades</h2><EventList events={events.filter(event => event.date >= today)} empty="Pronto compartiremos nuevas actividades. Puedes volver a consultar este calendario." /></section>
  </section>
}
