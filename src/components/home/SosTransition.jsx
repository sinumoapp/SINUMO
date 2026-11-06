import { SOS_DURATION } from '../../hooks/useSosTransition'

export default function SosTransition({ origin }) {
  if (!origin) return null
  return <div className="sos-transition" aria-hidden="true" style={{ '--sos-x': `${origin.x}px`, '--sos-y': `${origin.y}px`, '--sos-duration': `${SOS_DURATION}ms` }}>
    <span className="sos-radial" />
    {Array.from({ length: 6 }, (_, index) => <span key={index} className="sos-particle" style={{ '--particle-angle': `${index * 60}deg` }} />)}
  </div>
}
