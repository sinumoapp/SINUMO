import { useCallback, useLayoutEffect, useRef } from 'react'
import { originTransform, surfaceMotion, visibleOrigin } from '../utils/surfaceMotion'

// Capa de presencia para diálogos nativos: solo cambia atributos visuales e inert.
// Las acciones de formulario continúan en los componentes que las proporcionan.
export default function useSurfaceMotion({ elementRef, contentRef, openerRef, initialFocus }) {
  const controller = useRef(null)
  useLayoutEffect(() => {
    const element = elementRef.current, content = contentRef.current
    const opener = openerRef?.current ?? document.activeElement
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const oldOverflow = document.body.style.overflow
    let disposed = false, closing = false, phase = 'opening', animation = null, timer = null, pendingAction = null, generation = 0
    document.body.style.overflow = 'hidden'
    element.style.setProperty('--surface-open-duration', `${surfaceMotion.opening}ms`)
    element.style.setProperty('--surface-close-duration', `${surfaceMotion.closing}ms`)
    const setPhase = value => {
      phase = value; element.dataset.motion = value
      element.setAttribute('aria-busy', String(value !== 'open'))
      content.inert = value !== 'open'
    }
    setPhase('opening')
    element.showModal()
    const destination = element.getBoundingClientRect()
    element.focus({ preventScroll: true })

    const cancel = () => { generation++; clearTimeout(timer); animation?.cancel(); animation = null }
    const play = (frames, duration, complete) => {
      const version = ++generation
      let finished = false
      const finish = () => {
        if (!finished && !disposed && version === generation) {
          finished = true; clearTimeout(timer); timer = null
          // Conservar el último fotograma hasta que el consumidor finalice:
          // cancelar aquí revelaría el diálogo base (opacity: 1) antes del commit.
          complete()
        }
      }
      // Fallback independiente de animation.finished: un fallo visual no bloquea el cierre.
      timer = setTimeout(finish, duration + 60)
      try {
        animation = element.animate(frames, { duration, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'both' })
        animation.finished.then(finish, () => {})
      } catch { finish() }
    }
    const ready = () => {
      if (disposed || closing) return
      cancel() // El estado base coincide con el último fotograma de entrada.
      setPhase('open')
      const target = initialFocus.split(',').map(selector => element.querySelector(selector.trim())).find(Boolean) ?? element.querySelector('button')
      target?.focus({ preventScroll: true })
    }
    const finishClose = () => {
      if (disposed || phase === 'closed') return
      clearTimeout(timer); timer = null
      // Primero abandonar la capa modal manteniendo el fotograma de salida.
      // React puede programar el desmontaje para después de este callback.
      if (element.open) element.close()
      setPhase('closed')
      const action = pendingAction; pendingAction = null
      action?.()
    }
    const close = action => {
      if (disposed || closing) return
      closing = true; pendingAction = action
      const wasOpen = phase === 'open'
      const style = getComputedStyle(element), current = style.transform === 'none' ? 'translate(0px, 0px) scale(1)' : style.transform
      const opacity = style.opacity
      cancel()
      const finalRect = element.getBoundingClientRect()
      const target = originTransform(visibleOrigin(opener), finalRect)
      setPhase('closing')
      // El foco permanece en la raíz visible; los controles dejan de aceptar acciones.
      element.focus({ preventScroll: true })
      if (preference.matches) { finishClose(); return }
      const frames = [{ transform: current, opacity }, ...(wasOpen ? [{ transform: `translate(0px, 0px) scale(${surfaceMotion.exitOvershoot})`, opacity: 1, offset: .2 }] : []), { transform: target, opacity: 0 }]
      play(frames, surfaceMotion.closing, finishClose)
    }
    controller.current = { close }
    if (preference.matches) ready()
    else play([
      { transform: originTransform(visibleOrigin(opener), destination), opacity: 0 },
      { transform: `translate(0px, 0px) scale(${surfaceMotion.enterOvershoot})`, opacity: 1, offset: .78 },
      { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
    ], surfaceMotion.opening, ready)
    const changed = event => {
      if (!event.matches) return
      if (closing) finishClose()
      else ready()
    }
    preference.addEventListener('change', changed)
    return () => {
      disposed = true; pendingAction = null; controller.current = null
      preference.removeEventListener('change', changed)
      if (element.open) element.close()
      cancel()
      document.body.style.overflow = oldOverflow
      // React restaura su selección al terminar la fase de mutaciones. Esperar
      // esa fase evita que reemplace el foco por el de una ventana anterior.
      queueMicrotask(() => {
        const activeDialog = [...document.querySelectorAll('dialog[open]')].at(-1)
        if (!element.isConnected && visibleOrigin(opener) && !opener.disabled && (!activeDialog || activeDialog.contains(opener))) opener.focus({ preventScroll: true })
      })
    }
  }, [elementRef, contentRef, openerRef, initialFocus])
  return useCallback(action => controller.current?.close(action), [])
}
