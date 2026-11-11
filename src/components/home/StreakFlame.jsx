import { useEffect, useState } from 'react'
import StreakArtwork from './StreakArtwork'
import useReducedMotion from '../../hooks/useReducedMotion'
import { createFlameMotion, FLAME_TIMING } from '../../state/streakFlameMotion'

export default function StreakFlame({ active = false, interactive = false, animation = 'idle', motionKey = null, tapDisabled = false }) {
  const [mode, setMode] = useState('idle')
  const [motion] = useState(() => createFlameMotion(setMode))
  const reduced = useReducedMotion()
  useEffect(() => { motion.setReducedMotion(reduced) }, [motion, reduced])
  useEffect(() => { motion.setTapDisabled(tapDisabled) }, [motion, tapDisabled])
  useEffect(() => {
    if (animation !== 'idle') motion.play(animation, motionKey)
  }, [motion, animation, motionKey])
  useEffect(() => () => motion.dispose(), [motion])
  const art = <span className={`streak-flame${active ? ' streak-flame--active' : ''}`} data-animation={mode} aria-hidden="true" style={{ '--flame-duration': `${FLAME_TIMING[mode] ?? 0}ms` }}>
    <span className="streak-flame-art"><StreakArtwork /></span>
    <span className="streak-glints">{Array.from({ length: 6 }, (_, index) => <i key={index}/>)}</span>
  </span>
  return interactive
    ? <button type="button" className="streak-flame-button" aria-label="Animar llama de Racha SINUMO" disabled={tapDisabled} onClick={() => motion.play('tap')} data-animating={mode !== 'idle'}>{art}</button>
    : <span role="img" aria-label="Llama oficial de Racha SINUMO">{art}</span>
}
