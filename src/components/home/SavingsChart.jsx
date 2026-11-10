import { formatSavings } from '../../utils/savings'
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { formatDateOnly, parseDateOnly } from '../../utils/dateOnly'
import useReducedMotion from '../../hooks/useReducedMotion'

function SavingsTooltip({ active, payload }) {
  const day = payload?.[0]?.payload
  if (!active || !day) return null
  return <div className="progress-tooltip"><span>{formatDateOnly(day.date)}</span><strong>{day.accumulated === null ? 'Sin ahorro acumulado calculable' : formatSavings(day.accumulated)}</strong><span>{day.status !== 'confirmed' ? day.status === 'pending' ? 'Pendiente de confirmación' : 'Sin registro' : `Ahorro del día: ${formatSavings(day.savings)}`}</span></div>
}
export default function SavingsChart({ days }) {
  const reduced = useReducedMotion()
  return <>
    <p className="progress-axis-caption">Ahorro acumulado estimado · CLP</p>
    <div className="progress-chart" aria-label="Evolución del ahorro. Usa las flechas izquierda y derecha para consultar las fechas."><ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <LineChart data={days} accessibilityLayer margin={{ top: 18, right: 16, bottom: 6, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.5} strokeDasharray="3 6" />
        <XAxis dataKey="date" tickFormatter={value => new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'numeric' }).format(parseDateOnly(value))} axisLine={false} tickLine={false} minTickGap={16} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
        <YAxis width={76} domain={[0, 'auto']} tickFormatter={formatSavings} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
        <Tooltip content={<SavingsTooltip />} filterNull={false} isAnimationActive={!reduced} />
        <Line type="linear" dataKey="accumulated" name="Ahorro acumulado" stroke="var(--accent)" strokeWidth={3} connectNulls={false} dot={{ r: 4, fill: 'var(--surface)', strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={!reduced} animationDuration={400} />
      </LineChart>
    </ResponsiveContainer></div>
    <p className="progress-chart-help">Los huecos representan días sin ahorro calculable. No se supone ahorro ni consumo cero en días sin confirmar.</p>
    <details className="progress-records"><summary>Ver ahorro por día</summary><table><caption className="home-sr-only">Ahorro estimado del período seleccionado</caption><thead><tr><th scope="col">Fecha</th><th scope="col">Del día</th><th scope="col">Acumulado</th></tr></thead><tbody>{days.map(day => <tr key={day.date}><th scope="row">{formatDateOnly(day.date)}</th><td>{day.status !== 'confirmed' ? day.status === 'pending' ? 'Sin confirmar' : 'Sin registro' : formatSavings(day.savings)}</td><td>{day.accumulated === null ? '—' : formatSavings(day.accumulated)}</td></tr>)}</tbody></table></details>
  </>
}
