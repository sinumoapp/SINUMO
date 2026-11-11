import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import Numo from '../Numo'
import useReducedMotion from '../../hooks/useReducedMotion'
import { placeTourCard, tourTarget, visibleTourTarget } from '../../utils/tourGeometry'
import '../../styles/guided-tour.css'

export default function NumoGuidedTour({ tour, scopeRef, openerRef, onFinish, onInterrupt }) {
  const [index, setIndex] = useState(0), [layout, setLayout] = useState(null), [farewell, setFarewell] = useState(false)
  const dialog = useRef(null), card = useRef(null), message = useRef(null), lock = useRef(false), timer = useRef(null), alive = useRef(false)
  const callbacks = useRef({ onFinish, onInterrupt }), direction = useRef(1)
  const reduced = useReducedMotion(), id = useId().replaceAll(':', ''), step = tour.steps[index]
  const Illustration = step?.illustration
  const positioned = Boolean(layout && (farewell ? layout.farewell : layout.stepId === step?.id))
  useEffect(() => { callbacks.current = { onFinish, onInterrupt } }, [onFinish, onInterrupt])

  useLayoutEffect(() => {
    const element = dialog.current, scope = scopeRef.current
    const section = scope?.dataset.tourSection
    const opener = openerRef.current ?? document.activeElement, scroll = window.scrollY
    const scrollers = [...(scope?.querySelectorAll('[data-tour-scroll]') ?? [])].map(node => ({ node, left: node.scrollLeft, top: node.scrollTop }))
    const overflow = document.body.style.overflow
    if (document.querySelector('dialog[open]')) { callbacks.current.onInterrupt(); return }
    alive.current = true
    document.body.style.overflow = 'hidden'
    document.body.dataset.guidedTourActive = 'true'
    element.showModal(); element.focus({ preventScroll: true })
    return () => {
      alive.current = false
      clearTimeout(timer.current)
      element.close()
      document.body.style.overflow = overflow
      delete document.body.dataset.guidedTourActive
      for (const { node, left, top } of scrollers) if (node.isConnected) node.scrollTo({ left, top, behavior: 'instant' })
      if (scope?.isConnected && !scope.hidden && scope.dataset.tourSection === section) window.scrollTo({ top: scroll, behavior: 'instant' })
      queueMicrotask(() => {
        if (opener?.isConnected && !opener.disabled && !document.querySelector('dialog[open]') && !opener.closest('[inert], [hidden]')) opener.focus({ preventScroll: true })
      })
    }
  }, [openerRef, scopeRef])

  useLayoutEffect(() => {
    let frame = 0, aligned = false, disposed = false, placed = false
    const scope = scopeRef.current, element = dialog.current, panel = card.current
    const target = step && tourTarget(step.target, scope)
    const measure = () => {
      frame = 0
      if (disposed) return
      if (!farewell && !visibleTourTarget(target)) {
        let next = index + direction.current
        while (next >= 0 && next < tour.steps.length && !visibleTourTarget(tourTarget(tour.steps[next].target, scope))) next += direction.current
        if (next >= 0 && next < tour.steps.length) setIndex(next)
        else callbacks.current.onInterrupt()
        return
      }
      const viewport = window.visualViewport
      const style = getComputedStyle(element), x = viewport?.offsetLeft ?? 0, y = viewport?.offsetTop ?? 0
      const bounds = { left: x + parseFloat(style.paddingLeft), top: y + parseFloat(style.paddingTop), right: x + (viewport?.width ?? innerWidth) - parseFloat(style.paddingRight), bottom: y + (viewport?.height ?? innerHeight) - parseFloat(style.paddingBottom) }
      let targetInObstacle = false
      for (const obstacleId of tour.avoidTargets ?? []) {
        const obstacle = tourTarget(obstacleId, scope) ?? tourTarget(obstacleId, document)
        if (visibleTourTarget(obstacle)) {
          bounds.bottom = Math.min(bounds.bottom, obstacle.getBoundingClientRect().top - 12)
          if (target && obstacle.contains(target)) targetInObstacle = true
        }
      }
      let width = Math.min(380, bounds.right-bounds.left)
      panel.style.width = `${width}px`
      panel.dataset.compact = 'false'
      let naturalHeight = panel.offsetHeight + Math.max(0, message.current.scrollHeight-message.current.clientHeight)
      if (farewell) {
        placed = true
        setLayout({ farewell: true, hole: null, card: { left: bounds.left+(bounds.right-bounds.left-width)/2, top: bounds.top+Math.max(0,(bounds.bottom-bounds.top-naturalHeight)/2), width, maxHeight: bounds.bottom-bounds.top } })
        return
      }
      let rect = target.getBoundingClientRect()
      const scroller = target.closest('[data-tour-scroll]')
      if (scroller && scroller !== target) {
        const visible = scroller.getBoundingClientRect()
        if (!aligned && (rect.left < visible.left+8 || rect.right > visible.right-8)) {
          scroller.scrollBy({ left: rect.left+rect.width/2-visible.left-visible.width/2, behavior: reduced ? 'instant' : 'smooth' })
          aligned = true
        }
        // Do not reveal a clipped flower while its horizontal journey is still
        // running; keep measuring through the existing captured scroll events.
        if (rect.width <= visible.width-12 && (rect.left < visible.left+6 || rect.right > visible.right-6)) return
        // Measure the actual clipped portion, never world coordinates.
        rect = { left: Math.max(rect.left, visible.left), right: Math.min(rect.right, visible.right), top: Math.max(rect.top, visible.top), bottom: Math.min(rect.bottom, visible.bottom) }
        rect.width = rect.right-rect.left; rect.height = rect.bottom-rect.top
        if (rect.width <= 0 || rect.height <= 0) { aligned = true; return }
      }
      if (step.allowOverlap) {
        placed = true; aligned = true
        setLayout({ stepId: step.id, hole: { x: Math.max(x+3,rect.left), y: Math.max(y+3,rect.top), width: Math.min(rect.right,x+(viewport?.width ?? innerWidth)-3)-Math.max(x+3,rect.left), height: Math.min(rect.bottom,y+(viewport?.height ?? innerHeight)-3)-Math.max(y+3,rect.top) }, card: { left: bounds.left+(bounds.right-bounds.left-width)/2, top: bounds.top, width, maxHeight: bounds.bottom-bounds.top } })
        return
      }
      if (!aligned) {
        aligned = true
        const placement = placeTourCard(rect, { width, height: naturalHeight }, bounds, step.preferredPlacement)
        if (rect.top < bounds.top+8 || rect.bottom > bounds.bottom-8 || !placement || placement.maxHeight < naturalHeight) {
          window.scrollBy({ top: rect.bottom-bounds.bottom+8, behavior: reduced ? 'instant' : 'smooth' })
          rect = target.getBoundingClientRect()
        }
      }
      const targetBottom = targetInObstacle ? y+(viewport?.height ?? innerHeight)-6 : bounds.bottom
      if (rect.top < y+6 || rect.bottom > targetBottom) return
      let placement = placeTourCard(rect, { width, height: naturalHeight }, bounds, step.preferredPlacement)
      // Tall cards such as savings on a small phone leave more room beside
      // them than above. Reflow the same dialogue instead of hiding its text.
      if (!placement || placement.maxHeight < naturalHeight) {
        const right = bounds.right-rect.right-16, left = rect.left-bounds.left-16
        const side = right >= left ? 'right' : 'left'
        const available = Math.max(right, left)
        if (available >= 128) {
          width = Math.min(380, available)
          panel.style.width = `${width}px`; panel.dataset.compact = String(width < 220)
          naturalHeight = panel.offsetHeight + Math.max(0, message.current.scrollHeight-message.current.clientHeight)
          placement = placeTourCard(rect, { width, height: naturalHeight }, bounds, side)
        }
      }
      if (!placement) return
      placed = true
      setLayout({ stepId: step.id, card: placement, hole: { x: rect.left-6, y: rect.top-6, width: rect.width+12, height: rect.height+12 } })
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure) }
    const resize = () => { aligned = false; schedule() }
    const observer = new ResizeObserver(schedule)
    observer.observe(panel); if (target) observer.observe(target)
    const removal = new MutationObserver(() => { if (target && !target.isConnected) schedule() })
    if (scope) removal.observe(scope, { childList: true, subtree: true })
    window.addEventListener('scroll', schedule, { passive: true, capture: true })
    window.addEventListener('resize', resize)
    scope?.addEventListener('transitionend', schedule)
    window.visualViewport?.addEventListener('resize', resize)
    window.visualViewport?.addEventListener('scroll', schedule)
    schedule()
    // An unplaceable target must never leave an invisible modal blocking Home.
    const watchdog = setTimeout(() => { if (!placed) callbacks.current.onInterrupt() }, 1600)
    return () => {
      disposed = true; clearTimeout(watchdog); cancelAnimationFrame(frame)
      observer.disconnect(); removal.disconnect()
      window.removeEventListener('scroll', schedule, true); window.removeEventListener('resize', resize)
      scope?.removeEventListener('transitionend', schedule)
      window.visualViewport?.removeEventListener('resize', resize); window.visualViewport?.removeEventListener('scroll', schedule)
    }
  }, [index, step, tour, scopeRef, reduced, farewell])

  useEffect(() => {
    if (positioned) card.current?.focus({ preventScroll: true })
  }, [index, farewell, positioned])

  const finish = status => {
    if (lock.current) return
    lock.current = true; callbacks.current.onFinish(status)
  }
  const go = async delta => {
    if (lock.current || !positioned || farewell) return
    lock.current = true
    try {
      const allowed = await step.onAdvance?.({ direction: delta, stepId: step.id })
      if (!alive.current) return
      if (allowed === false) { lock.current = false; return }
      if (delta === 1 && index === tour.steps.length-1) {
        setFarewell(true)
        timer.current = setTimeout(() => callbacks.current.onFinish('completed'), 2800)
      } else {
        direction.current = delta; setIndex(current => current+delta)
        timer.current = setTimeout(() => { lock.current = false }, reduced ? 180 : 350)
      }
    } catch { if (alive.current) { lock.current = false; callbacks.current.onInterrupt() } }
  }
  return <dialog ref={dialog} className="numo-tour" data-ready={positioned} data-step-id={farewell ? 'farewell' : step?.id} data-farewell={farewell} aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-message`}
    onCancel={event => { event.preventDefault(); if (farewell) callbacks.current.onFinish('completed'); else { lock.current = false; finish('skipped') } }}
    onKeyDown={event => {
      if (event.key !== 'Tab') return
      const buttons = [...dialog.current.querySelectorAll('button:not(:disabled), [tabindex="0"]')]
      const first = buttons[0], last = buttons.at(-1)
      if (event.shiftKey && (document.activeElement === first || document.activeElement === card.current)) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }}>
    <svg className="numo-tour-spotlight" width="100%" height="100%" aria-hidden="true">
      <defs><mask id={`${id}-mask`} maskUnits="userSpaceOnUse"><rect width="100%" height="100%" fill="white"/>{layout?.hole && <rect {...layout.hole} rx="18" fill="black"/>}</mask></defs>
      <rect width="100%" height="100%" fill="#170e25" fillOpacity=".48" mask={`url(#${id}-mask)`}/>
      {layout?.hole && <rect {...layout.hole} rx="18" fill="none" stroke="var(--turquoise)" strokeWidth="3"/>}
    </svg>
    <section ref={card} className="numo-tour-card" data-compact={layout?.card.width < 220} tabIndex={-1} style={layout ? { left: layout.card.left, top: layout.card.top, width: layout.card.width, maxHeight: layout.card.maxHeight } : undefined}>
      <header><div className="numo-tour-mascot"><Numo animation={farewell ? 'farewell' : 'greeting'} breathing={false}/></div><div><h2 id={`${id}-title`}>{tour.title}</h2><span className="numo-tour-progress" aria-live="polite">{farewell ? 'Recorrido terminado' : `${index+1} de ${tour.steps.length}`}</span></div>{!farewell && <button type="button" className="numo-tour-skip" onClick={() => finish('skipped')}>Omitir</button>}</header>
      <p ref={message} id={`${id}-message`} className="numo-tour-message" tabIndex={0} aria-live="polite" aria-atomic="true">{farewell ? tour.farewell : step?.message}</p>
      {!farewell && Illustration && <span className="numo-tour-example" role="img" aria-label={step.illustrationLabel ?? 'Ejemplo visual'}><Illustration/></span>}
      <footer>{farewell ? <button type="button" className="numo-tour-next" onClick={() => callbacks.current.onFinish('completed')}>Cerrar</button> : <>{index > 0 && <button type="button" className="numo-tour-previous" onClick={() => go(-1)}>Anterior</button>}<button type="button" className="numo-tour-next" onClick={() => go(1)}>{index === tour.steps.length-1 ? '¡Entendido!' : 'Siguiente'}</button></>}</footer>
    </section>
  </dialog>
}
