import { useEffect, useRef, useState } from 'react'
import Avatar from '../onboarding/Avatar'
import ProfileMenuItem from './ProfileMenuItem'
import useReducedMotion from '../../hooks/useReducedMotion'

const DRAWER_DURATION = 280

export default function ProfileDrawer({ profile, onDismiss, onNavigate, openerRef, children, notifications = false }) {
  const dialog = useRef(null), timer = useRef(null), closing = useRef(false)
  const [leaving, setLeaving] = useState(false)
  const reduced = useReducedMotion()
  useEffect(() => {
    const element = dialog.current, opener = openerRef.current
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    element.showModal()
    element.querySelector('.profile-drawer-close')?.focus()
    return () => {
      clearTimeout(timer.current); element.close()
      document.body.style.overflow = overflow
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [openerRef])
  const close = (destination, achievementId) => {
    if (closing.current) return
    closing.current = true
    setLeaving(true)
    const finish = () => { onDismiss(); if (destination) onNavigate(destination, achievementId) }
    if (reduced) finish()
    else timer.current = setTimeout(finish, DRAWER_DURATION)
  }
  return <dialog ref={dialog} className={`profile-drawer${notifications ? ' notifications-drawer' : ''}${leaving ? ' profile-drawer--leaving' : ''}`} style={{ '--drawer-duration': `${DRAWER_DURATION}ms` }} aria-labelledby={notifications ? "notifications-title" : "profile-drawer-title"}
    onCancel={event => { event.preventDefault(); close() }} onClick={event => {
      const bounds = event.currentTarget.getBoundingClientRect()
      if (event.target === event.currentTarget && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) close()
    }}>
    <div className="profile-drawer-content">
      <button className="profile-drawer-close" type="button" aria-label={notifications ? "Cerrar notificaciones" : "Cerrar menú de perfil"} onClick={() => close()}>×</button>
      {/* The render callback only installs close as an event handler; it never reads refs. */}
      {/* eslint-disable-next-line react-hooks/refs */}
      {notifications ? children({ close }) : <>
      <button type="button" className="profile-drawer-heading" onClick={() => close('profile')}>
        <Avatar avatarId={profile.avatarId} /><span><strong>{profile.nickname || 'Tu espacio SINUMO'}</strong><span id="profile-drawer-title">MI PERFIL</span></span>
      </button>
      <nav aria-label="Menú de perfil">
        <ProfileMenuItem icon="medal" label="MIS LOGROS" onClick={() => close('achievements')} />
        <ProfileMenuItem icon="sprout" label={'MI JARD\u00cdN'} onClick={() => close('goals')} />
        <ProfileMenuItem icon="numo" label="NUMO" onClick={() => close('numo-corner')} />
        <ProfileMenuItem icon="calendar" label="CALENDARIO" onClick={() => close('calendar')} />
      </nav>
      <div className="profile-drawer-settings">
        <ProfileMenuItem icon="accessibility" label="SINUMO Fácil" subtitle="Una experiencia más sencilla y guiada" featured onClick={() => close('easy')} />
        <ProfileMenuItem icon="settings" label="CONFIGURACIÓN" onClick={() => close('settings')} />
      </div>
    </>}
    </div>
  </dialog>
}
