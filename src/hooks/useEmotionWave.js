import { useCallback, useLayoutEffect, useRef } from 'react'

export const EMOTION_WAVE_MS = 550
export const EMOTION_SWAY_MS = 1900

export default function useEmotionWave(backgroundRef, rippleRef) {
  const controller = useRef(null)
  useLayoutEffect(() => {
    const background = backgroundRef.current, ripple = rippleRef.current
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let wave = null, sway = null, generation = 0, target = background.style.backgroundColor || '#F8F6FD'
    const cancel = () => { generation++; wave?.cancel(); sway?.cancel(); wave = null; sway = null }
    const settle = () => { background.style.backgroundColor = target; cancel(); ripple.style.clipPath = 'circle(0px at 0px 0px)' }
    controller.current = (color, button) => {
      const rect = background.getBoundingClientRect(), source = button.getBoundingClientRect()
      const currentTransform = getComputedStyle(background).transform
      background.style.backgroundColor = target
      cancel(); target = color
      if (media.matches) { settle(); return }
      const version = generation
      const x = source.left + source.width / 2 - rect.left, y = source.top + source.height / 2 - rect.top
      const radius = Math.max(Math.hypot(x,y),Math.hypot(rect.width-x,y),Math.hypot(x,rect.height-y),Math.hypot(rect.width-x,rect.height-y)) + 2
      ripple.style.backgroundColor = color
      ripple.style.clipPath = `circle(0px at ${x}px ${y}px)`
      try {
        wave = ripple.animate([{clipPath:`circle(0px at ${x}px ${y}px)`},{clipPath:`circle(${radius}px at ${x}px ${y}px)`}],{duration:EMOTION_WAVE_MS,easing:'cubic-bezier(.2,.7,.3,1)',fill:'both'})
        wave.finished.then(()=>{if(version===generation){background.style.backgroundColor=color;wave?.cancel();wave=null;ripple.style.clipPath='circle(0px at 0px 0px)'}},()=>{})
        // Solo se mueve el fondo decorativo: los botones y sus áreas táctiles quedan fijos.
        sway = background.animate([{transform:currentTransform==='none'?'translate(0px,0px)':currentTransform},{transform:'translate(2px,-5px)',offset:.2},{transform:'translate(-1px,2px)',offset:.55},{transform:'translate(.5px,-1px)',offset:.8},{transform:'translate(0px,0px)'}],{duration:EMOTION_SWAY_MS,easing:'ease-out'})
      } catch { settle() }
    }
    const change = event=>{if(event.matches)settle()}
    media.addEventListener('change',change)
    return ()=>{controller.current=null;cancel();media.removeEventListener('change',change)}
  },[backgroundRef,rippleRef])
  return useCallback((color,button)=>controller.current?.(color,button),[])
}
