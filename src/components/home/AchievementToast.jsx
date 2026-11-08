import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AchievementMedal } from './Achievements'
import useReducedMotion from '../../hooks/useReducedMotion'

export default function AchievementToast({ notification, onDismiss, onPhaseChange, speed = 1, preview = false }) {
  const callbacks = useRef({ onDismiss, onPhaseChange })
  const reduced = useReducedMotion()
  const factor = 1 / Math.min(2, Math.max(.25, speed))
  useEffect(() => { callbacks.current = { onDismiss, onPhaseChange } }, [onDismiss, onPhaseChange])
  useEffect(() => {
    const phase = value => callbacks.current.onPhaseChange?.(value)
    phase(reduced ? 'celebrando' : 'apareciendo')
    const timers = []
    if (!reduced) {
      timers.push(setTimeout(() => phase('desbloqueando'), 450 * factor))
      timers.push(setTimeout(() => phase('celebrando'), 750 * factor))
      timers.push(setTimeout(() => phase('saliendo'), 3400 * factor))
    }
    timers.push(setTimeout(() => { phase('inactiva'); callbacks.current.onDismiss() }, 3700 * factor))
    return () => timers.forEach(clearTimeout)
  }, [notification.id, factor, reduced])
  const timing = Object.fromEntries([450,300,3400,500,750,550,220,1400].map(ms => [`--achievement-${ms}`, `${ms * factor}ms`]))
  const celebration = <div className={`achievement-celebration-layer${preview ? ' achievement-celebration-layer--preview' : ''}`}><aside className={`achievement-toast${preview ? ' achievement-toast--preview' : ''}`} style={timing} aria-label="Logro desbloqueado">
    <span className="achievement-effects" aria-hidden="true"><span className="achievement-rays">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--ray': `${i * 30}deg` }}/>)}</span></span>
    <AchievementMedal animated achievementId={notification.achievementId} definition={notification.definition}/>
    <div role="status"><strong>¡Logro desbloqueado!</strong><h2>{notification.title}</h2><p>{notification.message}</p></div>
    <button type="button" aria-label="Cerrar aviso de logro" onClick={onDismiss}>×</button>
  </aside></div>
  return preview ? celebration : createPortal(celebration, document.body)
}
