import { useRef, useState } from 'react'
import StreakArtwork from './StreakArtwork'

export default function StreakFlame({ active = false, igniting = false, interactive = false, autoPlay = false }) {
  const [running, setRunning] = useState(autoPlay)
  const lock = useRef(autoPlay)
  const start = () => {
    if (lock.current) return
    lock.current = true
    setRunning(true)
  }
  const art = <span className={`streak-flame${active ? ' streak-flame--active' : ''}${igniting ? ' streak-flame--igniting' : ''}${running ? ' streak-flame--playing' : ''}`} aria-hidden="true" onAnimationEnd={event => {
    if (event.target !== event.currentTarget) return
    lock.current = false
    setRunning(false)
  }}>
    <span className="streak-flame-art"><StreakArtwork /></span>
    <span className="streak-glints">{Array.from({ length: 6 }, (_, index) => <i key={index}>✧</i>)}</span>
  </span>
  return interactive ? <button type="button" className="streak-flame-button" aria-label="Animar llama de Racha SINUMO" onClick={start} data-animating={running}>{art}</button> : art
}
