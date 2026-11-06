import { useRef, useState } from 'react'
import Avatar from '../../components/onboarding/Avatar'
import AvatarPicker from '../../components/onboarding/AvatarPicker'
import Button from '../../components/Button'
import { genderOptions, nicknameCharacters } from '../../utils/profile'

export default function PersonalizationPage({ profile, dispatch, editing = false, onDone }) {
  const [showAvatars, setShowAvatars] = useState(false)
  const avatarOpener = useRef(null)
  const openAvatars = event => { avatarOpener.current = event.currentTarget; setShowAvatars(true) }
  const count = nicknameCharacters(profile.nickname).length
  const change = (field, value) => dispatch({ type: 'profile', field, value })
  return <div className="personalization-page">
    <header className="personalization-heading"><h1 tabIndex={-1}>{editing ? 'MI PERFIL' : 'PERSONALIZA TU EXPERIENCIA'}</h1><p>Queremos que este espacio se sienta tuyo.</p></header>
    <form className="personalization-form" onSubmit={event => { event.preventDefault(); if (editing) onDone?.(); else dispatch({ type: 'continuePersonalization' }) }}>
      <div className="profile-avatar-section">
        <button type="button" className="profile-avatar-trigger" aria-label="Elegir avatar" aria-haspopup="dialog" onClick={openAvatars}><Avatar avatarId={profile.avatarId} /></button>
        <button className="profile-avatar-link" type="button" aria-haspopup="dialog" onClick={openAvatars}>ELEGIR AVATAR</button>
      </div>
      <div className="onboarding-panel field-card">
        <label htmlFor="profile-nickname">NOMBRE O APODO</label>
        <input id="profile-nickname" type="text" value={profile.nickname} placeholder="¿Cómo quieres que te llamemos?" autoComplete="off"
          aria-describedby="profile-nickname-help profile-nickname-count" onChange={event => change('nickname', event.target.value)} onBlur={() => change('nickname', profile.nickname.trim())} />
        <small id="profile-nickname-help">No necesitas indicar tu nombre legal. Este campo es opcional.</small>
        <small id="profile-nickname-count" className="profile-counter">{count >= 24 ? `${count}/30 caracteres` : 'Hasta 30 caracteres, incluidos emojis.'}</small>
      </div>
      <section className="onboarding-panel profile-gender" aria-labelledby="profile-gender-title">
        <h2 id="profile-gender-title">GÉNERO</h2>
        <div role="radiogroup" aria-labelledby="profile-gender-title">
          {genderOptions.map(([value, label]) => <label className="choice" key={value}>
            <input type="radio" name="profile-gender" value={value} checked={profile.gender === value} onChange={() => change('gender', value)} />
            <span>{label}</span>
          </label>)}
        </div>
      </section>
      <section className="onboarding-panel profile-notifications" aria-labelledby="profile-notifications-title">
        <h2 id="profile-notifications-title">¿QUIERES RECIBIR NOTIFICACIONES DE NUMO?</h2>
        <p>Recordatorios y mensajes para acompañarte en tu proceso.</p>
        <div className="profile-notification-row">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3Zm5 3h4" /></svg>
          <div><strong>Mensajes de NUMO</strong><span className="profile-coming-soon">PRÓXIMAMENTE</span></div>
          <input className="profile-notification-switch" type="checkbox" role="switch" aria-label="Notificaciones de NUMO, próximamente" checked={false} disabled readOnly />
        </div>
      </section>
      <Button type="submit">{editing ? 'VOLVER A INICIO' : 'CONTINUAR'}</Button>
    </form>
    {showAvatars && <AvatarPicker openerRef={avatarOpener} value={profile.avatarId} onDismiss={() => setShowAvatars(false)} onConfirm={avatarId => { change('avatarId', avatarId); setShowAvatars(false) }} />}
  </div>
}
