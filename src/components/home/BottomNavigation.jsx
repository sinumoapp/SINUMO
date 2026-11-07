import HomeIcon from './HomeIcon'
import { SOS_DURATION } from '../../hooks/useSosTransition'
import useNavigationGeometry from '../../hooks/useNavigationGeometry'

const sections = [['home', 'INICIO', 'home'], ['relax', 'RELAJACIÓN', 'relax'], ['sos', 'SOS', null], ['chart', 'GRÁFICOS', 'chart'], ['modules', 'Módulos', 'star']]
export default function BottomNavigation({ section, onNavigate, onSos, disabled, collapsed = false, onExpand, sosActive = false }) {
  const navRef = useNavigationGeometry()
  return <nav ref={navRef} className={`home-bottom-nav${collapsed ? ' home-bottom-nav--collapsed' : ''}${sosActive ? ' home-bottom-nav--sos-active' : ''}`} style={{ '--sos-duration': `${SOS_DURATION}ms` }}
    aria-label={collapsed ? 'Navegación principal retraída. Pulsa Enter o Espacio para expandir.' : 'Navegación principal'} tabIndex={collapsed ? 0 : -1}
    onFocusCapture={onExpand}
    onKeyDown={event => {
      if (collapsed && event.target === event.currentTarget && ['Enter', ' '].includes(event.key)) { event.preventDefault(); onExpand?.() }
    }}
    onClickCapture={event => {
      if (collapsed && !event.target.closest('.home-nav-sos')) { event.preventDefault(); event.stopPropagation(); onExpand?.() }
    }}>
    {sections.map(([id, label, icon]) => <button key={id} type="button" className={`home-nav-button${id === 'sos' ? ' home-nav-sos' : ''}`} disabled={disabled}
      inert={collapsed && id !== 'sos'} aria-hidden={collapsed && id !== 'sos' ? true : undefined} aria-label={id === 'sos' ? 'SOS: apoyo frente a las ganas de fumar' : undefined}
      aria-current={(section === 'record' ? 'home' : section === 'module-preview' ? 'modules' : section) === id ? 'page' : undefined} onClick={event => id === 'sos' && onSos ? onSos(event) : onNavigate(id)}>
      {icon ? <><span className="home-nav-icon"><HomeIcon name={icon} /></span><span className="home-nav-label">{label}</span></> : <span className="home-sos-circle"><HomeIcon name="siren" /><span>SOS</span></span>}
    </button>)}
  </nav>
}
