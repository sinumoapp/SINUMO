import { useCallback, useEffect, useRef, useState } from 'react'
import Logo from './Logo'
import Credits from './Credits'

const FADE_MS = 500
const LOGO_MS = 2000
const CREDITS_MS = 2500

export default function Intro({ onComplete }) {
  const [stage, setStage] = useState('logo')
  const [leaving, setLeaving] = useState(false)
  const timers = useRef([])
  const locked = useRef(false)

  const cancelTimers = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }, [])

  const advance = useCallback(() => {
    // El bloqueo es inmediato: dos eventos no pueden programar dos avances.
    if (locked.current) return
    locked.current = true
    cancelTimers()
    setLeaving(true)
    timers.current.push(setTimeout(() => {
      if (stage === 'logo') {
        setLeaving(false)
        setStage('credits')
      } else onComplete()
    }, FADE_MS))
  }, [cancelTimers, onComplete, stage])

  useEffect(() => {
    locked.current = false
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (preference.matches) { onComplete(); return }
    const duration = stage === 'logo' ? LOGO_MS : CREDITS_MS
    timers.current.push(setTimeout(advance, duration - FADE_MS))
    const handlePreference = (event) => {
      if (event.matches) { cancelTimers(); onComplete() }
    }
    preference.addEventListener('change', handlePreference)
    return () => {
      cancelTimers()
      preference.removeEventListener('change', handlePreference)
    }
  }, [advance, cancelTimers, onComplete, stage])

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!event.repeat) advance()
    }
  }

  return <main className="intro-shell">
    <div className="screen intro" role="button" tabIndex={0}
      aria-label={stage === 'logo' ? 'Presentación de SINUMO. Avanzar a créditos' : 'Créditos de SINUMO. Avanzar a la selección de modalidad'}
      onClick={(event) => { if (event.detail <= 1) advance() }} onKeyDown={handleKeyDown}>
    <div key={stage} className={`intro-content ${leaving ? 'is-leaving' : ''}`}>
      {stage === 'logo' ? <h1 className="intro-logo"><Logo /></h1> : <Credits />}
    </div>
    </div>
  </main>
}
