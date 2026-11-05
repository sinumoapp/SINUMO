import { useEffect, useState } from 'react'
import { createPageTransition, TRANSITION_MS } from '../state/pageTransition'

export default function usePageTransition() {
  const [motion, setMotion] = useState({ phase: 'idle', duration: TRANSITION_MS })
  const [controller] = useState(() => createPageTransition((phase, duration) => setMotion({ phase, duration })))
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    controller.setReducedMotion(preference.matches)
    const change = event => controller.setReducedMotion(event.matches)
    preference.addEventListener('change', change)
    return () => { controller.dispose(); preference.removeEventListener('change', change) }
  }, [controller])
  return { ...motion, busy: motion.phase !== 'idle', navigate: controller.navigate, isBusy: controller.isBusy }
}
