import { Sprout } from 'lucide-react'
import HomeIcon from './HomeIcon'

// Este espacio admite una silueta oficial de NUMO cuando exista el recurso.
function NumoMenuIcon() { return <span className="numo-menu-placeholder" aria-hidden="true">N</span> }

export default function ProfileMenuItem({ icon, label, subtitle, featured = false, disabled = false, onClick }) {
  return <button className={`profile-menu-item${featured ? ' profile-menu-item--featured' : ''}`} type="button" disabled={disabled} onClick={onClick}>
    <span className="profile-menu-icon">{icon === 'numo' ? <NumoMenuIcon /> : icon === 'sprout' ? <Sprout data-menu-icon="sprout" aria-hidden="true"/> : <HomeIcon name={icon} />}</span>
    <span>{label}{subtitle && <small>{subtitle}</small>}{disabled && <small>PRÓXIMAMENTE</small>}</span>
    <span aria-hidden="true">{disabled ? <HomeIcon name="lock" /> : '›'}</span>
  </button>
}
