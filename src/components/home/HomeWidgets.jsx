import Numo from '../Numo'
import HomeIcon from './HomeIcon'
import { formatDateOnly } from '../../utils/dateOnly'
import HomeWidgetEntry from './HomeWidgetEntry'

function Leaves({ className = '' }) {
  return <svg className={`home-leaves ${className}`} viewBox="0 0 70 90" fill="currentColor" aria-hidden="true"><path d="M34 88C33 58 43 29 57 8c-2 31-13 48-23 54C13 56 6 44 8 34c16 4 22 13 25 28-2-30-10-42-12-56 20 8 24 24 16 43 14-13 25-14 31-12-3 18-14 29-33 32l-1 19Z" /></svg>
}

const formatCLP = number => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(number)

export function NextModule({ module = { id: 'respiratorio', title: 'Respiratorio' } }) {
  return <section className="home-card home-next-module" aria-label={`${module.title}, bloqueado por ahora`}>
    <Leaves /><h2>Tu próximo módulo</h2>
    <div className="home-module-body"><span className="home-icon-bubble home-module-icon"><HomeIcon name="lungs" /></span>
      <div><strong>{module.title}</strong><span className="home-tag"><HomeIcon name="lock" />Bloqueado por ahora</span></div>
      <span className="home-module-lock"><HomeIcon name="lock" /></span>
    </div><Leaves className="home-leaves--right" />
  </section>
}

export default function HomeWidgets({ phrase, summary, reference, metadata, consumption, today, todayConfirmed, onRecord, onAdvice }) {
  const noReference = reference?.daily === 0 ? 'La reducción no corresponde con una referencia inicial de 0.' : reference?.daily > 0 ? 'Todavía no hay días confirmados para calcular la reducción.' : 'Necesitamos una referencia diaria válida y días confirmados.'
  return <>
    <HomeWidgetEntry key="numo" order={0}><button type="button" className="home-card home-numo" onClick={onAdvice} aria-label={`Un momento con NUMO: ${phrase}`}>
      <span className="home-numo-spark" aria-hidden="true">✧</span><Numo breathing={false} /><div className="home-numo-copy"><h2>{phrase}</h2><p>Avanza a tu propio ritmo.</p><small>Consejo provisional · Abrir</small></div>
      <svg className="home-numo-waves" viewBox="0 0 600 65" preserveAspectRatio="none" aria-hidden="true"><path fill="#dfccfa" d="M0 30Q80 65 170 35T340 37T600 10V65H0Z" /><path fill="#9cdedc" d="M0 12Q70-8 170 42T380 40T600 34V65H0Z" /></svg>
    </button></HomeWidgetEntry>
    <div className="home-metrics">
      <HomeWidgetEntry key="money" order={1}><section className="home-card home-metric home-metric--money"><span className="home-icon-bubble"><HomeIcon name="money" /></span><div><h2>Dinero ahorrado</h2><strong>{summary.savings === null ? 'Aún sin datos' : formatCLP(summary.savings)}</strong></div><p>Ahorro estimado según tu referencia de precio.</p></section></HomeWidgetEntry>
      <HomeWidgetEntry key="avoided" order={2}><section className="home-card home-metric home-metric--avoided"><span className="home-icon-bubble"><HomeIcon name="cigarette" /></span><div><h2>Cigarrillos evitados</h2><strong>{summary.avoided === null ? 'Aún sin datos' : summary.avoided}</strong></div><p>Solo días registrados y confirmados.</p></section></HomeWidgetEntry>
    </div>
    {summary.avoided === null && <p className="home-help">{noReference}</p>}
    {summary.excludedDays > 0 && <p className="home-help">{summary.excludedDays} día(s) sin referencia suficiente no se incluyen en la reducción.</p>}
    <HomeWidgetEntry key="module" order={3}><NextModule /></HomeWidgetEntry>
    <div className="home-wellbeing"><HomeWidgetEntry key="streak" order={4}><section className={`home-card home-streak${summary.streak.allZero ? ' home-streak--zero' : ''}`}>
      <span className="home-icon-bubble"><HomeIcon name="calendar" /></span><div><h2>Racha SINUMO</h2><strong>{summary.streak.count} {summary.streak.count === 1 ? 'día' : 'días'}</strong><p className="home-streak-label">{summary.streak.allZero ? 'SIN FUMAR' : 'fumando menos que al inicio'}</p><span className="home-streak-spark" aria-hidden="true"><HomeIcon name={summary.streak.allZero ? 'star' : 'flame'} /></span><p>Días consecutivos confirmados con consumo menor que tu referencia.</p>
        {summary.streak.through && summary.streak.through !== today && <p>Hasta {formatDateOnly(summary.streak.through)}. Hoy sigue pendiente.</p>}
        {!summary.streak.count && <p>Puedes continuar tu registro a tu ritmo.</p>}</div>
    </section></HomeWidgetEntry>
    <HomeWidgetEntry key="time" order={5}><section className="home-card home-time"><span className="home-icon-bubble"><HomeIcon name="timer" /></span><div><h2>Tiempo sin fumar</h2><strong>Por definir</strong></div><p>Este contador está en evaluación. No calculamos un tiempo de abstinencia desde el inicio del perfil.</p><Leaves className="home-leaves--right" /></section></HomeWidgetEntry></div>
    <HomeWidgetEntry key="record" order={6}><button className="home-card home-record-cta" type="button" onClick={onRecord} disabled={!metadata?.trackingStartedOn}><span className="home-icon-bubble"><HomeIcon name="plus" /></span><span className="home-record-copy"><strong>Registrar consumo de hoy</strong><small>Cantidad, hora y desencadenante (opcional)</small></span><span className="home-record-arrow" aria-hidden="true">›</span></button></HomeWidgetEntry>
    <p className="home-help">El registro es opcional. También puedes confirmar un día con cero consumo.</p>
    {!todayConfirmed && <p className="home-help">Hoy está pendiente de confirmación. Un consumo parcial de hoy no se incluye en los indicadores.</p>}
    <details className="home-reference"><summary>Fechas y referencia de seguimiento</summary>
      <p>Perfil creado: {metadata?.profileCreatedAt ? new Date(metadata.profileCreatedAt).toLocaleDateString('es-CL') : 'Pendiente'}.</p>
      <p>Inicio del seguimiento: {formatDateOnly(metadata?.trackingStartedOn) || 'Guardando…'}.</p>
      <p>Fecha de abandono declarada: {formatDateOnly(consumption.quitDate) || 'No indicada'}.</p>
      <p>Referencia diaria: {reference?.daily ?? 'No indicada'} cigarrillos. No se deduce de Fagerström.</p>
      <p>No se rellenan días sin registros ni se inventa consumo anterior al seguimiento.</p>
    </details>
  </>
}
