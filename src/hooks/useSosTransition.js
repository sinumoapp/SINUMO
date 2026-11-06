import { useEffect, useRef, useState } from 'react'

export const SOS_DURATION = 500

export default function useSosTransition(onComplete) {
  const [effect, setEffect] = useState(null)
  const timer = useRef(null), running = useRef(false)
  useEffect(() => () => { clearTimeout(timer.current); running.current = false }, [])
  const start = event => {
    if (running.current) return
    running.current = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onComplete()
      timer.current = setTimeout(() => { running.current = false }, 0)
      return
    }
    const bounds = event.currentTarget.getBoundingClientRect()
    setEffect({ x: bounds.left + bounds.width / 2, y: Math.min(window.innerHeight - 24, bounds.top + bounds.height / 2) })
    // El temporizador garantiza el acceso aunque no se ejecute la animación CSS.
    timer.current = setTimeout(() => {
      setEffect(null); running.current = false; onComplete()
    }, SOS_DURATION)
  }
  return { effect, start, active: Boolean(effect) }
}
