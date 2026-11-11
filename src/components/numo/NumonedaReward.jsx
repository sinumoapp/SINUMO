import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import NumonedaIcon from './NumonedaIcon'
import '../../styles/numonedas.css'

export default function NumonedaReward({ entry, onDismiss }) {
  const [visible, setVisible] = useState(false), dismiss = useRef(onDismiss)
  useEffect(() => { dismiss.current = onDismiss }, [onDismiss])
  useEffect(() => {
    let timer, finishTimer, showing = false
    const show = () => {
      clearTimeout(timer)
      if (document.hidden || document.querySelector('dialog[open],.achievement-celebration-layer,.streak-celebration,.sos-experience,.sos-transition')) {
        clearTimeout(finishTimer)
        if (showing) { showing = false; setVisible(false) }
        timer = setTimeout(show, 300); return
      }
      if (showing) return
      showing = true; setVisible(true); finishTimer = setTimeout(() => dismiss.current(entry.id), 2800)
    }
    const observer = new MutationObserver(show)
    observer.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['open'] })
    document.addEventListener('visibilitychange', show)
    timer = setTimeout(show, 200)
    return () => { clearTimeout(timer); clearTimeout(finishTimer); observer.disconnect(); document.removeEventListener('visibilitychange', show) }
  }, [entry.id])
  return visible ? createPortal(<aside className="numoneda-reward" role="status" aria-label="NUMONEDAS obtenidas"><NumonedaIcon/><div><strong>+{entry.amount} NUMONEDAS</strong><span>{entry.concept}</span></div><button type="button" aria-label="Omitir animación de NUMONEDAS" onClick={() => onDismiss(entry.id)}>×</button></aside>, document.body) : null
}
