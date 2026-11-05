import { officialImages } from '../assets/officialImages'
import Numo from '../components/Numo'
import Button from '../components/Button'
export default function MainMenu({ onNavigate }) {
  return <main className="screen screen-enter"><div className="menu-content">
    <h1 className="menu-logo"><img className="menu-wordmark" src={officialImages.wordmark} alt="SINUMO" /></h1>
    <Numo animation="idle" />
    <nav className="menu-actions" aria-label="Acceso a SINUMO">
      <Button onClick={() => onNavigate('enter')}>ENTRAR</Button>
      <Button variant="easy" onClick={() => onNavigate('easy')}>SINUMO FÁCIL</Button>
    </nav>
  </div></main>
}
