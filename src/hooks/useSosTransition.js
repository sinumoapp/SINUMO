import { useEffect, useRef, useState } from 'react'
import { createSosProcess, idleSos } from '../state/sosProcess'
export { SOS_DURATION } from '../state/sosProcess'

export default function useSosTransition() {
  const [state, setState] = useState(idleSos)
  const [controller] = useState(() => createSosProcess(setState))
  const session = useRef(null)
  const supportOpen = useRef(false)
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const visibility = () => controller.setPaused(document.hidden || supportOpen.current)
    const reduced = event => controller.setReducedMotion(event.matches)
    const back = () => { supportOpen.current = false; if (session.current) controller.stop() }
    document.addEventListener('visibilitychange', visibility)
    preference.addEventListener('change', reduced)
    window.addEventListener('popstate', back)
    return () => {
      controller.dispose()
      document.removeEventListener('visibilitychange', visibility)
      preference.removeEventListener('change', reduced)
      window.removeEventListener('popstate', back)
    }
  }, [controller])
  useEffect(() => {
    if (state.phase !== 'idle' || !session.current) return
    const previous = session.current
    session.current = null
    const frame = requestAnimationFrame(() => {
      window.scrollTo({ top: previous.scroll, behavior: 'instant' })
      const opener = previous.opener?.isConnected ? previous.opener : document.querySelector('.home-nav-sos')
      opener?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [state.phase])
  const start = event => {
    const bounds = (event.currentTarget.querySelector('.home-sos-circle') ?? event.currentTarget).getBoundingClientRect()
    const origin = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
    if (!controller.start(origin, window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return
    const id = `sinumo-sos:${Date.now()}`
    session.current = { id, scroll: window.scrollY, opener: event.currentTarget }
    history.pushState({ ...history.state, sinumoSos: id }, '')
  }
  const exit = () => {
    if (session.current && history.state?.sinumoSos === session.current.id) history.back()
    supportOpen.current = false
    controller.stop()
  }
  return { ...state, start, exit, active: state.phase !== 'idle', setSkipPause: controller.setSkipPause, advancePhrase: controller.advancePhrase, setSupportOpen: value => { supportOpen.current = value; controller.setPaused(value || document.hidden) } }
}
