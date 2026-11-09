import { useContext, useId, useMemo, useState } from 'react'
import { ChartNoAxesColumnIncreasing } from 'lucide-react'
import { getDailyProgress } from '../../state/progress'
import { formatDateOnly } from '../../utils/dateOnly'
import HomeWidgetEntry from './HomeWidgetEntry'
import DailyConsumptionChart from './DailyConsumptionChart'
import ConsumptionCalendar from './ConsumptionCalendar'
import { ProgressPreviewContext } from '../../state/progressPreviewContext'
import '../../styles/progress.css'

export default function ProgressPage({ data, today }) {
  const [view, setView] = useState('progress')
  const [period, setPeriod] = useState(7)
  const id = useId()
  const preview = useContext(ProgressPreviewContext)
  const simulated = import.meta.env.DEV && preview?.enabled
  const source = simulated ? preview.data : data
  const { records, periods, metadata } = source
  const progress = useMemo(() => getDailyProgress({ records, periods, metadata }, today, period), [records, periods, metadata, today, period])
  const tabs = [['progress', 'Mi progreso'], ['calendar', 'Mi calendario']]
  const changeTab = event => {
    const index = tabs.findIndex(([key]) => key === view)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : event.key === 'ArrowRight' ? (index + 1) % 2 : event.key === 'ArrowLeft' ? (index + 1) % 2 : null
    if (next === null) return
    event.preventDefault()
    setView(tabs[next][0])
    event.currentTarget.parentElement.querySelectorAll('[role="tab"]')[next].focus()
  }
  return <section className="progress-page" aria-labelledby={`${id}-heading`}>
    <header className="progress-heading"><span className="home-icon-bubble" aria-hidden="true"><ChartNoAxesColumnIncreasing /></span><h1 id={`${id}-heading`} tabIndex={-1}>Mi progreso</h1></header>
    {import.meta.env.DEV && simulated && <p className="progress-simulation-notice" role="status">Datos simulados — DEV</p>}
    <div className="progress-tabs" role="tablist" aria-label="Vistas de progreso">
      {tabs.map(([key, title]) => <button key={key} type="button" role="tab" id={`${id}-${key}-tab`} aria-selected={view === key} aria-controls={`${id}-${key}-panel`} tabIndex={view === key ? 0 : -1} onClick={() => setView(key)} onKeyDown={changeTab}>{title}</button>)}
    </div>
    <div role="tabpanel" id={`${id}-progress-panel`} aria-labelledby={`${id}-progress-tab`} hidden={view !== 'progress'}>
      {view === 'progress' && <HomeWidgetEntry order={0}><section className="home-card progress-consumption" aria-labelledby={`${id}-consumption`}>
        <div className="progress-card-heading"><h2 id={`${id}-consumption`}>Mi consumo diario</h2><div className="progress-period" role="group" aria-label="Período del gráfico">{[7, 30].map(days => <button key={days} type="button" aria-pressed={period === days} onClick={() => setPeriod(days)}>{days} días</button>)}</div></div>
        <p className="progress-date-range">{formatDateOnly(progress.days[0]?.date)} — {formatDateOnly(today)}</p>
        {progress.days.some(day => day.total !== null) ? <DailyConsumptionChart days={progress.days} initialConsumption={progress.initialConsumption} />
          : <div className="progress-empty"><span className="home-icon-bubble" aria-hidden="true"><ChartNoAxesColumnIncreasing /></span><p>{progress.hasConfirmedRecords ? `No hay registros confirmados en estos ${period} días.` : 'Cuando registres tu consumo, podrás observar aquí tus avances'}</p></div>}
      </section></HomeWidgetEntry>}
    </div>
    <div role="tabpanel" id={`${id}-calendar-panel`} aria-labelledby={`${id}-calendar-tab`} hidden={view !== 'calendar'}>
      {view === 'calendar' && <ConsumptionCalendar data={source} today={today} />}
    </div>
  </section>
}
