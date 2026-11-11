import StreakFlame from './StreakFlame'
import { useEffect, useRef } from 'react'
import { FLAME_TIMING } from '../../state/streakFlameMotion'

export default function StreakCelebration({ event, onComplete }) {
  const complete = useRef(onComplete)
  useEffect(() => { complete.current = onComplete }, [onComplete])
  useEffect(() => {
    const timer = setTimeout(() => complete.current(event.key), FLAME_TIMING.presentation)
    return () => clearTimeout(timer)
  }, [event.key])
  return <div className="streak-celebration-layer">
    <div className="streak-celebration" role="status" aria-live="polite" aria-atomic="true" style={{ '--streak-presentation-duration': `${FLAME_TIMING.presentation}ms` }}>
      <StreakFlame active animation="celebrate" motionKey={event.key}/>
      <span className="streak-celebration-title">Racha SINUMO</span>
      <strong>{event.count} {event.count === 1 ? 'día' : 'días'}</strong>
    </div>
  </div>
}
