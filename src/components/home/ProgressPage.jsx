import useGuidedTour from '../../hooks/useGuidedTour'
import SectionTour from '../tours/SectionTour'
import { progressTour } from '../../data/guidedTours'
import { useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import { ChartNoAxesColumnIncreasing } from 'lucide-react'
import { getDailyProgress, getSavingsProgress } from '../../state/progress'
import { formatDateOnly } from '../../utils/dateOnly'
import { formatSavings } from '../../utils/savings'
import HomeWidgetEntry from './HomeWidgetEntry'
import DailyConsumptionChart from './DailyConsumptionChart'
import SavingsChart from './SavingsChart'
import ConsumptionCalendar from './ConsumptionCalendar'
import { ProgressPreviewContext } from '../../state/progressPreviewContext'
import '../../styles/progress.css'

export default function ProgressPage({ data, today, initialSection = null, navigationReady = true, guidance }) {
  const [view, setView] = useState('progress')
  const [period, setPeriod] = useState(7)
  const [section, setSection] = useState(initialSection === 'savings' ? 'savings' : 'consumption')
  const tourScope = useRef(null)
  const tour = useGuidedTour({...guidance,tour:progressTour,scopeRef:tourScope,eligible:Boolean(guidance?.eligible&&navigationReady),ready:Boolean(guidance?.ready)})
  const visibleView = tour.active ? 'progress' : view
  const visibleSection = tour.active ? 'consumption' : section
  const targetHeading = useRef(null), arrivalHandled = useRef(false)
  useEffect(() => {
    if (!initialSection || !navigationReady || arrivalHandled.current) return
    const frame = requestAnimationFrame(() => {
      targetHeading.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
      targetHeading.current?.focus({ preventScroll: true })
      arrivalHandled.current = true
    })
    return () => cancelAnimationFrame(frame)
  }, [initialSection, navigationReady])
  const id = useId()
  const preview = useContext(ProgressPreviewContext)
  const simulated = import.meta.env.DEV && preview?.enabled
  const source = simulated ? preview.data : data
  const { records, periods, metadata } = source
  const progress = useMemo(() => getDailyProgress({ records, periods, metadata }, today, period), [records, periods, metadata, today, period])
  const savings = useMemo(() => getSavingsProgress(source, today, period), [source, today, period])
  const tabs = [['progress', 'Mi progreso'], ['calendar', 'Mi calendario']]
  const changeTab = event => {
    const index = tabs.findIndex(([key]) => key === view)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : ['ArrowRight', 'ArrowLeft'].includes(event.key) ? (index + 1) % 2 : null
    if (next === null) return
    event.preventDefault(); setView(tabs[next][0])
    event.currentTarget.parentElement.querySelectorAll('[role="tab"]')[next].focus()
  }
  return <section ref={tourScope} data-tour-section="progress" className="progress-page" aria-labelledby={`${id}-heading`}>
    <SectionTour controller={tour} tour={progressTour} scopeRef={tourScope} disabled={!navigationReady}/>
    <header className="progress-heading"><span className="home-icon-bubble" aria-hidden="true"><ChartNoAxesColumnIncreasing /></span><h1 id={`${id}-heading`} tabIndex={-1}>Mi progreso</h1></header>
    {import.meta.env.DEV && simulated && <p className="progress-simulation-notice" role="status">Datos simulados — DEV</p>}
    <div className="progress-tabs" role="tablist" aria-label="Vistas de progreso">
      {tabs.map(([key, title]) => <button data-tour-id={key==='calendar' ? 'progress-calendar' : undefined} key={key} type="button" role="tab" id={`${id}-${key}-tab`} aria-selected={visibleView === key} aria-controls={`${id}-${key}-panel`} tabIndex={visibleView === key ? 0 : -1} onClick={() => setView(key)} onKeyDown={changeTab}>{title}</button>)}
    </div>
    <div role="tabpanel" id={`${id}-progress-panel`} aria-labelledby={`${id}-progress-tab`} hidden={visibleView !== 'progress'}>
      {visibleView === 'progress' && <>
        <div data-tour-id="progress-chart-alternative" className="progress-sections" role="group" aria-label="Apartado de progreso">{[['consumption', 'Consumo'], ['savings', 'Ahorro']].map(([key, label]) => <button type="button" key={key} aria-pressed={visibleSection === key} onClick={() => setSection(key)}>{label}</button>)}</div>
        <HomeWidgetEntry order={0}><section className="home-card progress-consumption" aria-labelledby={`${id}-detail`}>
          <div className="progress-card-heading"><h2 ref={targetHeading} tabIndex={-1} id={`${id}-detail`}>{visibleSection === 'savings' ? 'Mi ahorro' : 'Mi consumo diario'}</h2><div data-tour-id="progress-period" className="progress-period" role="group" aria-label="Período del gráfico">{[7, 30].map(days => <button key={days} type="button" aria-pressed={period === days} onClick={() => setPeriod(days)}>{days} días</button>)}</div></div>
          <p className="progress-date-range">{formatDateOnly(progress.days[0]?.date)} — {formatDateOnly(today)}</p>
          {visibleSection === 'savings' ? <>
            <div className="progress-totals"><p>Acumulado estimado<strong>{formatSavings(savings.total.savings)}</strong></p><p>En estos {period} días<strong>{formatSavings(savings.period.savings)}</strong></p></div>
            {savings.days.some(day => day.accumulated !== null) ? <SavingsChart days={savings.days} /> : <div className="progress-empty"><p>Aún no hay ahorro acumulado calculable en este período. Se necesitan registros confirmados y una referencia de consumo y precio válida.</p></div>}
            <p className="progress-chart-help">Se estima por día confirmado: cigarrillos evitados × precio de cajetilla ÷ unidades, usando la referencia guardada para ese registro. El consumo por encima de la referencia aporta $0; no resta ahorro anterior. Si falta un precio necesario, el acumulado queda sin calcular.</p>
            {savings.total.excludedDays > 0 && <p className="progress-chart-help">{savings.total.excludedDays} día(s) sin referencia suficiente se excluyen de la estimación.</p>}
          </> : <>
            <p className="progress-avoided">Cigarrillos evitados estimados: <strong>{savings.total.avoided ?? 'Aún sin datos'}</strong></p>
            {progress.days.some(day => day.total !== null) ? <DailyConsumptionChart days={progress.days} initialConsumption={progress.initialConsumption} /> : <div data-tour-id="progress-chart" className="progress-empty"><span className="home-icon-bubble" aria-hidden="true"><ChartNoAxesColumnIncreasing /></span><p>{progress.hasConfirmedRecords ? `No hay registros confirmados en estos ${period} días.` : 'Cuando registres tu consumo, podrás observar aquí tus avances'}</p></div>}
            <p className="progress-chart-help">Suma de la reducción diaria frente a la referencia de cada registro confirmado, sin sumar días pendientes ni sin registro. Un consumo mayor que la referencia no resta reducciones anteriores.</p>
          </>}
        </section></HomeWidgetEntry>
      </>}
    </div>
    <div role="tabpanel" id={`${id}-calendar-panel`} aria-labelledby={`${id}-calendar-tab`} hidden={visibleView !== 'calendar'}>{visibleView === 'calendar' && <ConsumptionCalendar data={source} today={today} />}</div>
  </section>
}
