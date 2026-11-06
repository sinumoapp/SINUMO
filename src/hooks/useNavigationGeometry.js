import { useLayoutEffect, useRef } from 'react'

// Medidas de distribución: offsetTop/offsetHeight no incluyen transformaciones.
// Así se puede recalcular incluso con la barra retraída o en transición.
function offsetWithin(element, container) {
  let top = container.clientTop
  for (let current = element; current && current !== container; current = current.offsetParent) top += current.offsetTop
  return top
}

export default function useNavigationGeometry() {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const nav = ref.current
    const icon = nav.querySelector('.home-nav-icon')
    const sos = nav.querySelector('.home-sos-circle')
    const label = nav.querySelector('.home-nav-label')
    let frame = 0
    const measure = () => {
      frame = 0
      const values = {
        '--nav-height': nav.offsetHeight,
        '--nav-bottom-gap': parseFloat(getComputedStyle(nav).bottom) || 0,
        '--nav-icon-offset': offsetWithin(icon, nav),
        '--nav-icon-height': icon.offsetHeight,
        '--nav-sos-offset': offsetWithin(sos, nav),
        '--nav-sos-height': sos.offsetHeight,
      }
      for (const [name, value] of Object.entries(values)) nav.style.setProperty(name, `${value}px`)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure) }
    measure()
    const observer = new ResizeObserver(schedule)
    for (const element of [nav, icon, sos, label]) observer.observe(element)
    window.addEventListener('resize', schedule)
    window.visualViewport?.addEventListener('resize', schedule)
    return () => {
      observer.disconnect(); cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedule)
      window.visualViewport?.removeEventListener('resize', schedule)
    }
  }, [])
  return ref
}
