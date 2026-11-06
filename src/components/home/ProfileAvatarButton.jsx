import Avatar from '../onboarding/Avatar'

export default function ProfileAvatarButton({ profile, expanded, onClick, buttonRef, disabled }) {
  return <button ref={buttonRef} type="button" className="home-profile-slot home-profile-button" aria-label="Abrir menú de perfil" aria-haspopup="dialog" aria-expanded={expanded} disabled={disabled} onClick={onClick}>
    <Avatar avatarId={profile.avatarId} />
  </button>
}
