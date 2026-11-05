import Button from '../../components/Button'
import Numo from '../../components/Numo'

export default function WelcomePage({ onMenu }) {
  return <div className="onboarding-welcome">
    <h1 tabIndex={-1}>¡Bienvenido a SINUMO!</h1>
    <p className="onboarding-subtitle">Cada pequeño paso cuenta. Comencemos juntos.</p>
    <Numo />
    <p className="onboarding-note">Esta es una pantalla provisional. Todavía no calculamos estadísticas ni resultados personalizados.</p>
    <Button onClick={onMenu}>Volver al menú principal</Button>
  </div>
}
