import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts'
import { formatDateOnly, parseDateOnly } from '../../utils/dateOnly'
import useReducedMotion from '../../hooks/useReducedMotion'

const shortDate = value => {
  const date = parseDateOnly(value)
  return date ? new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'numeric' }).format(date) : ''
}
const dayDescription = day => day.status === 'confirmed'
  ? `${day.total} ${day.total === 1 ? 'cigarrillo' : 'cigarrillos'}${day.total === 0 ? ' · Confirmado' : ''}`
  : day.status === 'pending' ? 'Pendiente de confirmación' : 'Sin registro'

function ConsumptionBar({ x, y, width, height, payload }) {
  if (payload.total === null) return null
  // A zero marker sits on the baseline; no artificial positive-height bar.
  return payload.total === 0 ? <g className="progress-zero" aria-hidden="true">
    <circle cx={x + width / 2} cy={y} r={4} />
    <text x={x + width / 2} y={y - 10} textAnchor="middle">0</text>
  </g> : <rect className="progress-bar" x={x} y={y} width={width} height={height} rx={Math.min(9, width / 2)} />
}

function ConsumptionTooltip({ active, label, days }) {
  const day = days.find(item => item.date === label)
  if (!active || !day) return null
  return <div className="progress-tooltip"><span>{formatDateOnly(day.date)}</span><strong>{dayDescription(day)}</strong></div>
}

export default function DailyConsumptionChart({ days, initialConsumption }) {
  const reduced = useReducedMotion()
  const maximum = Math.max(1, initialConsumption ?? 0, ...days.map(day => day.total ?? 0))
  // Explicit integer ticks keep sparse and all-zero series readable as well.
  const step = Math.max(1, Math.ceil(maximum / 4))
  const ceiling = Math.ceil(maximum / step) * step
  const ticks = Array.from({ length: ceiling / step + 1 }, (_, index) => index * step)
  return <>
    <p className="progress-axis-caption">Cigarrillos por día</p>
    <div data-tour-id="progress-chart" className="progress-chart" aria-label="Consumo diario. Usa las flechas izquierda y derecha para consultar las fechas.">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={days} accessibilityLayer margin={{ top: 18, right: 12, bottom: 6, left: -12 }} barCategoryGap="35%">
          <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.5} strokeDasharray="3 6" />
          <XAxis dataKey="date" tickFormatter={shortDate} axisLine={false} tickLine={false} minTickGap={12} tickMargin={12} tick={{ fill: 'var(--text-muted)', fontSize: 14 }} />
          <YAxis domain={[0, ceiling]} ticks={ticks} allowDecimals={false} axisLine={false} tickLine={false} width={42} tick={{ fill: 'var(--text-muted)', fontSize: 14 }} />
          <Tooltip content={<ConsumptionTooltip days={days} />} filterNull={false} cursor={{ fill: 'var(--surface-soft)', fillOpacity: 0.5 }} isAnimationActive={!reduced} animationDuration={180} />
          {initialConsumption !== null && <ReferenceLine y={initialConsumption} stroke="var(--text-muted)" strokeDasharray="5 5" />}
          <Bar dataKey="total" name="Consumo diario" shape={<ConsumptionBar />} maxBarSize={42} isAnimationActive={!reduced} animationDuration={500} animationEasing="ease-out" />
        </BarChart>
      </ResponsiveContainer>
    </div>
    {initialConsumption !== null && <p className="progress-reference"><span aria-hidden="true" />Consumo inicial: {initialConsumption} {initialConsumption === 1 ? 'cigarrillo' : 'cigarrillos'}/día. Referencia informativa.</p>}
    <p className="progress-chart-help">El 0 indica un día confirmado sin cigarrillos. Los días sin confirmar quedan sin barra.</p>
    <details className="progress-records"><summary>Ver registros por día</summary>
      <table><caption className="home-sr-only">Consumo diario del período seleccionado</caption><thead><tr><th scope="col">Fecha</th><th scope="col">Consumo</th></tr></thead>
        <tbody>{days.map(day => <tr key={day.date}><th scope="row">{formatDateOnly(day.date)}</th><td>{dayDescription(day)}</td></tr>)}</tbody>
      </table>
    </details>
  </>
}
