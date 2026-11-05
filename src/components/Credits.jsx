import { officialImages } from '../assets/officialImages'
import CreditSymbol from './CreditSymbol'
const contributors = [
  { id: 'benjamin', name: 'Benjamin Medic L.', role: 'Kinesiólogo' },
  { id: 'felipe', name: 'Felipe Saavedra A.', role: 'Kinesiólogo' },
  { id: 'rodrigo', name: 'Rodrigo Taborga C.', role: 'Médico' },
  { id: 'anthony', name: 'Anthony Estrada R.', role: 'Médico' },
]
export default function Credits() {
  return <section className="credits" aria-labelledby="credits-title">
    <div className="accent-rays" aria-hidden="true"><i /><i /><i /></div>
    <h1 className="credits-title" id="credits-title">Desarrollado por:</h1>
    <ul className="credits-list">{contributors.map(({ id, name, role }) => <li key={id}>
      <span className="credit-symbol"><CreditSymbol kind={id} /></span>
      <div><strong>{name}</strong><span className="credit-role">{role}</span></div>
    </li>)}</ul>
    <img className="team-image" src={officialImages.team} alt="Ilustración de los cuatro integrantes del equipo SINUMO" />
  </section>
}
