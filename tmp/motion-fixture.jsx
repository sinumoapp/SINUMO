import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import AvatarPicker from '../src/components/onboarding/AvatarPicker'
import Avatar from '../src/components/onboarding/Avatar'
import SkipDialog from '../src/components/onboarding/SkipDialog'
import SinumoDatePicker from '../src/components/SinumoDatePicker'
import '../src/index.css'
import '../src/styles/onboarding.css'
import '../src/styles/personalization.css'

window.confirmCount = 0
window.skipCount = 0
window.calendarChanges = 0

export default function Fixture() {
  const [avatar, setAvatar] = useState('avatar_03'), [showAvatar, setShowAvatar] = useState(false), [showSkip, setShowSkip] = useState(false), [date, setDate] = useState('')
  const opener = useRef(null), skipOpener = useRef(null)
  return <main className="screen onboarding-screen"><section className="onboarding-shell personalization-page">
    <h1>Prueba con datos ficticios</h1>
    <button id="avatar-origin" className="profile-avatar-trigger" onClick={event => { opener.current = event.currentTarget; setShowAvatar(true) }}><Avatar avatarId={avatar} /></button>
    <button id="avatar-link-origin" className="button" onClick={event => { opener.current = event.currentTarget; setShowAvatar(true) }}>Abrir galería</button>
    <button ref={skipOpener} id="skip-origin" className="button" onClick={() => setShowSkip(true)}>Probar confirmación</button>
    <SinumoDatePicker animated id="fixture-date" label="Fecha de abandono opcional" value={date} onChange={value => { window.calendarChanges++; setDate(value) }} />
    <p id="selected-date">{date || 'Sin fecha'}</p>
    {showAvatar && <AvatarPicker openerRef={opener} value={avatar} onDismiss={() => setShowAvatar(false)} onConfirm={value => { window.confirmCount++; setAvatar(value); setShowAvatar(false) }} />}
    {showSkip && <SkipDialog openerRef={skipOpener} onDismiss={() => setShowSkip(false)} onConfirm={() => { window.skipCount++; setShowSkip(false) }} />}
  </section></main>
}
createRoot(document.getElementById('root')).render(<Fixture />)
