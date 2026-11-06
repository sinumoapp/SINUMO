import { useCallback, useEffect, useState } from 'react'

export const SCROLL_THRESHOLD = 28

export default function useRetractableNavigation(enabled) {
  const [collapsed, setCollapsed] = useState(false)
  const expand = useCallback(() => setCollapsed(false), [])
  useEffect(() => {
    if (!enabled) return
    let previous = Math.max(0, window.scrollY), distance = 0, frame = 0
    const check = () => {
      frame = 0
      const top = Math.max(0, window.scrollY)
      const delta = top - previous
      previous = top
      const editing = document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')
      const keyboard = window.visualViewport && window.innerHeight - window.visualViewport.height > 120
      const navigationFocused = document.activeElement?.matches(':focus-visible') && document.activeElement.closest('.home-bottom-nav')
      if (editing || keyboard || navigationFocused || document.querySelector('dialog[open]') || top < 32) {
        distance = 0; setCollapsed(false); return
      }
      if (!delta) return
      distance = Math.sign(delta) === Math.sign(distance) ? distance + delta : delta
      if (Math.abs(distance) >= SCROLL_THRESHOLD) { setCollapsed(distance > 0); distance = 0 }
    }
    const scroll = () => { if (!frame) frame = requestAnimationFrame(check) }
    window.addEventListener('scroll', scroll, { passive: true })
    return () => { window.removeEventListener('scroll', scroll); cancelAnimationFrame(frame) }
  }, [enabled])
  return { collapsed: enabled && collapsed, expand }
}
