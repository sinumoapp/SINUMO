import Button from '../../components/Button'
import Avatar from '../../components/onboarding/Avatar'
import { welcomeTitle, journeyGreeting } from '../../utils/profile'

export default function WelcomePage({ profile, onBegin }) {
  return <div className="onboarding-welcome personalized-welcome">
    <Avatar avatarId={profile.avatarId} />
    <h1 tabIndex={-1}>{welcomeTitle(profile.gender).toLocaleUpperCase('es')}</h1>
    <p className="personalized-journey">{journeyGreeting(profile.nickname)}</p>
    <p className="onboarding-subtitle">Este espacio te acompañará a tu propio ritmo.</p>
    <Button onClick={onBegin}>COMENZAR</Button>
  </div>
}
