import { House, Brain, MessageCircleHeart, ChartNoAxesColumnIncreasing, WandSparkles } from 'lucide-react'
import { SOS_DURATION } from '../../hooks/useSosTransition'
import useNavigationGeometry from '../../hooks/useNavigationGeometry'

const sections = [['home', 'INICIO', House], ['relax', 'RELAJACIÓN', Brain], ['sos', 'SOS', MessageCircleHeart], ['chart', 'GRÁFICOS', ChartNoAxesColumnIncreasing], ['modules', 'Módulos', WandSparkles]]
export default function BottomNavigation({ section, onNavigate, onSos, disabled, collapsed = false, onExpand, sosActive = false }) {
  const navRef = useNavigationGeometry()
  return <nav data-tour-id="home-navigation" ref={navRef} className={`home-bottom-nav${collapsed ? ' home-bottom-nav--collapsed' : ''}${sosActive ? ' home-bottom-nav--sos-active' : ''}`} style={{ '--sos-duration': `${SOS_DURATION}ms` }}
    aria-label={collapsed ? 'Navegación principal retraída. Pulsa Enter o Espacio para expandir.' : 'Navegación principal'} tabIndex={collapsed ? 0 : -1}
    onFocusCapture={onExpand}
    onKeyDown={event => {
      if (collapsed && event.target === event.currentTarget && ['Enter', ' '].includes(event.key)) { event.preventDefault(); onExpand?.() }
    }}
    onClickCapture={event => {
      if (collapsed && !event.target.closest('.home-nav-sos')) { event.preventDefault(); event.stopPropagation(); onExpand?.() }
    }}>
    {sections.map(([id, label, Icon]) => <button data-tour-id={id === 'sos' ? 'home-sos' : undefined} key={id} type="button" className={`home-nav-button${id === 'sos' ? ' home-nav-sos' : ''}`} disabled={disabled}
      inert={collapsed && id !== 'sos'} aria-hidden={collapsed && id !== 'sos' ? true : undefined} aria-label={id === 'sos' ? 'SOS: apoyo frente a las ganas de fumar' : undefined}
      aria-current={(section === 'record' ? 'home' : section === 'module-preview' ? 'modules' : section) === id ? 'page' : undefined} onClick={event => id === 'sos' && onSos ? onSos(event) : onNavigate(id)}>
      {id !== 'sos' ? <><span className="home-nav-icon"><Icon size={28} strokeWidth={2.4} aria-hidden="true" /></span><span className="home-nav-label">{label}</span></> : <span className="home-sos-circle"><Icon size={28} strokeWidth={2.4} aria-hidden="true" /><span>SOS</span></span>}
    </button>)}
  </nav>
}
