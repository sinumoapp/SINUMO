import { useState } from 'react'
import { getDailyProgress, getSavingsProgress } from '../../state/progress'
import { formatDateOnly } from '../../utils/dateOnly'
import { formatSavings } from '../../utils/savings'
import EasyInstruction from './EasyInstruction'
import { easyInstructions } from '../../data/easyInstructions'

export default function EasyProgress({ data,today }) {
  const [period,setPeriod]=useState(7)
  const progress=getDailyProgress(data,today,period),savings=getSavingsProgress(data,today,period)
  const confirmed=progress.days.filter(day=>day.status==='confirmed')
  const zeros=confirmed.filter(day=>day.total===0).length,missing=progress.days.filter(day=>day.status==='missing').length,pending=progress.days.filter(day=>day.status==='pending').length
  const maximum=Math.max(1,...confirmed.map(day=>day.total))
  return <section className="easy-progress">
    <h2 tabIndex={-1}>Mis avances</h2><EasyInstruction instruction={easyInstructions.progress}/>
    <div className="easy-period" role="group" aria-label="Periodo de mis avances">{[7,30].map(days=><button key={days} type="button" aria-pressed={period===days} onClick={()=>setPeriod(days)}>Últimos {days} días</button>)}</div>
    <p>{formatDateOnly(progress.days[0]?.date)} — {formatDateOnly(today)}</p>
    {!confirmed.length&&<p className="easy-panel" role="status">Todavía no hay suficientes registros para mostrar tus avances.</p>}
    <div className="easy-metrics">
      <section className="easy-panel"><h3>Cigarrillos registrados</h3><strong data-easy-metric="total">{confirmed.length?confirmed.reduce((sum,day)=>sum+day.total,0):'Sin datos'}</strong><p>Total de los días confirmados de este periodo.</p></section>
      <section className="easy-panel"><h3>Ahorro estimado</h3><strong data-easy-metric="savings">{formatSavings(savings.period.savings)}</strong><p>Estimación frente a tu consumo y precio de referencia. No confirma dinero guardado.</p></section>
      <section className="easy-panel"><h3>Cigarrillos evitados estimados</h3><strong data-easy-metric="avoided">{savings.period.avoided??'Sin datos'}</strong><p>Solo días confirmados con una referencia válida.</p></section>
    </div>
    <section className="easy-panel easy-days"><h3>Tus días en este periodo</h3><ul><li>{zeros} día(s) con registro de cero cigarrillos.</li><li>{confirmed.length-zeros} día(s) con consumo registrado.</li><li>{missing} día(s) sin información registrada.</li>{pending>0&&<li>{pending} día(s) pendientes de confirmar.</li>}</ul><p>Un día sin información no significa que no hayas fumado.</p>
      {confirmed.length>=2&&<details><summary>Ver cómo cambió mi consumo</summary><table><caption>Totales diarios confirmados; los demás días se indican por separado.</caption><thead><tr><th scope="col">Día</th><th scope="col">Registro</th></tr></thead><tbody>{progress.days.map(day=><tr key={day.date}><th scope="row">{formatDateOnly(day.date)}</th><td>{day.total===null?(day.status==='pending'?'Pendiente':'Sin información'):<><span>{day.total} cigarrillos</span><span className="easy-mini-bar" aria-hidden="true" style={{width:`${day.total/maximum*100}%`}}/></>}</td></tr>)}</tbody></table></details>}
    </section>
  </section>
}
