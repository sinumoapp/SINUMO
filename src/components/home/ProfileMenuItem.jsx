import HomeIcon from './HomeIcon'

// Este espacio admite una silueta oficial de NUMO cuando exista el recurso.
function NumoMenuIcon() { return <span className="numo-menu-placeholder" aria-hidden="true">N</span> }

export default function ProfileMenuItem({ icon, label, disabled = false, onClick }) {
  return <button className="profile-menu-item" type="button" disabled={disabled} onClick={onClick}>
    <span className="profile-menu-icon">{icon === 'numo' ? <NumoMenuIcon /> : <HomeIcon name={icon} />}</span>
    <span>{label}{disabled && <small>PRÓXIMAMENTE</small>}</span>
    <span aria-hidden="true">{disabled ? <HomeIcon name="lock" /> : '›'}</span>
  </button>
}
