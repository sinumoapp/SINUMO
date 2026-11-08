import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export default function AchievementHint({ definition, earned, children }) {
  const button = useRef(null), bubble = useRef(null), timer = useRef(null), pointer = useRef(null)
  const [visible, setVisible] = useState(false)
  const [present, setPresent] = useState(false)
  const [position, setPosition] = useState(null)
  const id = `achievement-hint-${definition.id}`
  const hide = () => { clearTimeout(timer.current); setVisible(false) }
  const show = () => { setPresent(true); setVisible(true) }
  useEffect(() => {
    const interrupt = () => { clearTimeout(timer.current); pointer.current = null; setVisible(false) }
    window.addEventListener('blur', interrupt)
    window.addEventListener('scroll', interrupt, true)
    window.addEventListener('resize', interrupt)
    window.addEventListener('pointerup', interrupt)
    window.addEventListener('pointercancel', interrupt)
    document.addEventListener('visibilitychange', interrupt)
    return () => {
      clearTimeout(timer.current)
      window.removeEventListener('blur', interrupt)
      window.removeEventListener('scroll', interrupt, true)
      window.removeEventListener('resize', interrupt)
      window.removeEventListener('pointerup', interrupt)
      window.removeEventListener('pointercancel', interrupt)
      document.removeEventListener('visibilitychange', interrupt)
    }
  }, [])
  useEffect(() => {
    if (visible || !present) return
    const exit = setTimeout(() => { setPresent(false); setPosition(null) }, 160)
    return () => clearTimeout(exit)
  }, [visible, present])
  useLayoutEffect(() => {
    if (!present || !visible) return
    const anchor = button.current.getBoundingClientRect(), rect = { width: bubble.current.offsetWidth, height: bubble.current.offsetHeight }
    const viewport = window.visualViewport
    const leftEdge = (viewport?.offsetLeft ?? 0) + 12, topEdge = (viewport?.offsetTop ?? 0) + 12
    const rightEdge = leftEdge + (viewport?.width ?? innerWidth) - 24
    const bottomEdge = topEdge + (viewport?.height ?? innerHeight) - 24
    const rightSpace = rightEdge - anchor.right, leftSpace = anchor.left - leftEdge
    let left, top, side
    if (Math.max(rightSpace, leftSpace) >= rect.width + 10) {
      side = rightSpace >= leftSpace ? 'right' : 'left'
      left = side === 'right' ? anchor.right + 10 : anchor.left - rect.width - 10
      top = anchor.top + (anchor.height - rect.height) / 2
    } else {
      side = bottomEdge - anchor.bottom >= rect.height + 10 ? 'bottom' : 'top'
      left = anchor.left + (anchor.width - rect.width) / 2
      top = side === 'bottom' ? anchor.bottom + 10 : anchor.top - rect.height - 10
    }
    setPosition({ left: Math.max(leftEdge, Math.min(left, rightEdge - rect.width)), top: Math.max(topEdge, Math.min(top, bottomEdge - rect.height)), side })
  }, [present, visible])
  const description = earned ? definition.description : definition.requirement
  return <>
    <button ref={button} className="achievement-open" type="button" aria-describedby={id}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return
        pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
        try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* A native scroll may have already cancelled the pointer. */ }
        timer.current = setTimeout(show, 280)
      }}
      onPointerMove={event => { const start = pointer.current; if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) hide() }}
      onPointerUp={event => { pointer.current = null; hide(); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId) }}
      onPointerCancel={() => { pointer.current = null; hide() }} onLostPointerCapture={hide}
      onContextMenu={event => event.preventDefault()}
      onFocus={event => { if (event.currentTarget.matches(':focus-visible')) show() }} onBlur={hide}
      onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); hide() } else if (['Enter',' '].includes(event.key)) { event.preventDefault(); show() } }}>
      {children}
    </button>
    <span id={id} className="home-sr-only">{definition.title}. {earned ? 'Desbloqueado. ' : 'Bloqueado. '}{description}{earned && ` ${earned.dateKind === 'recognized' ? 'Reconocido' : 'Obtenido'} el ${new Date(earned.unlockedAt).toLocaleDateString('es-CL')}.`}</span>
    {present && createPortal(<div ref={bubble} className={`achievement-hint${visible && position ? ' is-visible' : ''}`} style={{ left: position?.left ?? 12, top: position?.top ?? 12 }} data-side={position?.side} aria-hidden="true">
      <strong>{definition.title}</strong><p>{description}</p>{earned && <p>{earned.dateKind === 'recognized' ? 'Reconocido el ' : 'Obtenido el '}<time dateTime={earned.unlockedAt}>{new Date(earned.unlockedAt).toLocaleDateString('es-CL')}</time>{earned.dateKind === 'recognized' && <small>La fecha original no está disponible.</small>}</p>}
    </div>, document.body)}
  </>
}
