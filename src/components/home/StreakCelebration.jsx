import StreakFlame from './StreakFlame'

export default function StreakCelebration({ event, onComplete }) {
  return <div className="streak-celebration-layer">
    <div className="streak-celebration" role="status" aria-live="polite" aria-atomic="true" onAnimationEnd={animation => {
      if (animation.target === animation.currentTarget) onComplete(event.key)
    }}>
      <StreakFlame active igniting />
      <span className="streak-celebration-title">Racha SINUMO</span>
      <strong>{event.count} {event.count === 1 ? 'día' : 'días'}</strong>
    </div>
  </div>
}
