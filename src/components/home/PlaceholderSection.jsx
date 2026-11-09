const content = {
  relax: ['RELAJACIÓN', 'Próximamente encontrarás técnicas para acompañarte en momentos difíciles.'],
  sos: ['ESTAMOS CONTIGO', 'Pronto encontrarás aquí herramientas de regulación y apoyo frente a las ganas de fumar.'],
  goals: ['OBJETIVOS', 'Estamos preparando este espacio. Próximamente podrás explorar tus objetivos.'],
}
export default function PlaceholderSection({ section }) {
  const [title, message] = content[section]
  return <><h1 tabIndex={-1}>{title}</h1><section className="home-card home-placeholder"><p>{message}</p><span className="home-tag">PRÓXIMAMENTE</span>{section === 'sos' && <p className="home-help">Este espacio no es un servicio de urgencias.</p>}</section></>
}
