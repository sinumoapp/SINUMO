import { formatDateOnly } from '../../utils/dateOnly'
import { isConfirmedRecord } from '../../state/tracking'

const content = {
  relax: ['RELAJACIÓN', 'Próximamente encontrarás técnicas para acompañarte en momentos difíciles.'],
  sos: ['ESTAMOS CONTIGO', 'Pronto encontrarás aquí herramientas de regulación y apoyo frente a las ganas de fumar.'],
  goals: ['OBJETIVOS', 'Estamos preparando este espacio. Próximamente podrás explorar tus objetivos.'],
}
export default function PlaceholderSection({ section, records, metadata, today }) {
  if (section === 'chart') {
    const confirmed = records.filter(record => isConfirmedRecord(record, metadata?.trackingStartedOn, today))
    return <><h1 tabIndex={-1}>GRÁFICOS</h1><section className="home-card"><h2>Resumen de registros confirmados</h2>{confirmed.length ? <ul className="home-summary-list">{confirmed.map(record => <li key={record.date}>{formatDateOnly(record.date)}: {record.total} cigarrillos.</li>)}</ul> : <p>Aún sin datos confirmados.</p>}<p>Los gráficos detallados se incorporarán posteriormente.</p></section></>
  }
  const [title, message] = content[section]
  return <><h1 tabIndex={-1}>{title}</h1><section className="home-card home-placeholder"><p>{message}</p><span className="home-tag">PRÓXIMAMENTE</span>{section === 'sos' && <p className="home-help">Este espacio no es un servicio de urgencias.</p>}</section></>
}
