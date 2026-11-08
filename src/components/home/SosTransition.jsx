import { SOS_DURATION } from '../../hooks/useSosTransition'

export default function SosTransition({ origin }) {
  if (!origin) return null
  return <div className="sos-transition" aria-hidden="true" style={{ '--sos-x': `${origin.x}px`, '--sos-y': `${origin.y}px`, '--sos-duration': `${SOS_DURATION}ms` }}>
    {Array.from({ length: 4 }, (_, index) => <span key={index} className="sos-wave" style={{ '--wave-delay': `${index * 90}ms`, '--wave-opacity': .5 + index * .12 }} />)}
  </div>
}
