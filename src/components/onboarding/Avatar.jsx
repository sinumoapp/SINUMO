import { getAvatar } from '../../data/avatars'

export default function Avatar({ avatarId }) {
  const avatar = getAvatar(avatarId)
  return <span className="profile-avatar" role="img" data-avatar-id={avatar?.id} aria-label={avatar ? avatar.label : 'Sin avatar seleccionado'}
    style={avatar?.image ? { '--avatar-image-scale': avatar.crop?.scale ?? 1, '--avatar-image-x': avatar.crop?.x ?? '0%', '--avatar-image-y': avatar.crop?.y ?? '0%' } : undefined}>
    {avatar?.image ? <img src={avatar.image} alt="" /> : <span className="profile-avatar-placeholder" aria-hidden="true">{avatar?.marker ?? 'SINUMO'}</span>}
  </span>
}
