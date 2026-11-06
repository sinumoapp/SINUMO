import { useEffect, useRef, useState } from 'react'
import { avatars } from '../../data/avatars'
import Avatar from './Avatar'
import Button from '../Button'
import AnimatedDialog from '../AnimatedDialog'

export default function AvatarPicker({ value, onDismiss, onConfirm, openerRef }) {
  const [draft, setDraft] = useState(value)
  const [selectedByUser, setSelectedByUser] = useState(null)
  const dialog = useRef(null)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(entries => { for (const entry of entries) entry.target.classList.toggle('is-visible', entry.isIntersecting) })
    dialog.current.querySelectorAll('.avatar-option').forEach(option => observer.observe(option))
    return () => observer.disconnect()
  }, [])

  return <AnimatedDialog className="avatar-dialog" dialogRef={dialog} labelledBy="avatar-picker-title" describedBy="avatar-picker-note" openerRef={openerRef}
    initialFocus="input:checked, input" floating onDismiss={onDismiss}>
    {({ close }) => <div className="avatar-dialog-content">
      <header><h2 id="avatar-picker-title">ELIGE TU AVATAR</h2><button type="button" className="avatar-dialog-close" aria-label="Cerrar selector de avatar sin guardar" onClick={() => close()}>×</button></header>
      <p id="avatar-picker-note">Elige el avatar que más te represente. Puedes cambiarlo después.</p>
      <div className="avatar-gallery" role="radiogroup" aria-label="Avatares disponibles">
        {avatars.map((avatar, index) => <label className="avatar-option" key={avatar.id} data-selected-by-user={selectedByUser === avatar.id ? 'true' : undefined} style={{ '--avatar-float-delay': `${index * -.39}s` }}>
          <input type="radio" name="profile-avatar" value={avatar.id} aria-label={`Seleccionar ${avatar.label.toLocaleLowerCase('es')}`} checked={draft === avatar.id} onChange={() => { setDraft(avatar.id); setSelectedByUser(avatar.id) }} />
          <span className="avatar-option-float"><span className="avatar-option-visual"><span aria-hidden="true"><Avatar avatarId={avatar.id} /></span><span className="avatar-check" aria-hidden="true">{draft === avatar.id ? '✓' : ''}</span></span></span>
        </label>)}
      </div>
      <Button disabled={!draft} onClick={() => close(() => onConfirm(draft))}>ELEGIR AVATAR</Button>
      <Button variant="easy" onClick={() => close()}>Cancelar</Button>
    </div>}
  </AnimatedDialog>
}
