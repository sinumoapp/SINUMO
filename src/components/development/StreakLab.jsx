import { useState } from 'react'
import StreakFlame from '../home/StreakFlame'
import StreakCelebration from '../home/StreakCelebration'
import '../../styles/streak.css'

// Imported only by the DEV panel. No store, persistence, or progress callbacks.
export default function StreakLab({ realCelebrationActive }) {
  const [days, setDays] = useState('1')
  const [play, setPlay] = useState(0)
  const [preview, setPreview] = useState(null)
  const valid = /^\d+$/.test(days) && Number.isSafeInteger(Number(days))
  return <section className="streak-lab" aria-labelledby="streak-lab-title">
    <h3 id="streak-lab-title">LABORATORIO DE RACHA</h3>
    <div className="streak-lab-art"><StreakFlame active interactive animation={play > 0 ? 'tap' : 'idle'} motionKey={play} tapDisabled={realCelebrationActive || !!preview}/></div>
    <button type="button" disabled={realCelebrationActive || !!preview} onClick={() => setPlay(value => value + 1)}>Probar tap</button>
    <label htmlFor="streak-preview-days">Días de la prueba</label>
    <input id="streak-preview-days" type="number" min="0" step="1" value={days} onChange={event => setDays(event.target.value)} />
    <button type="button" disabled={!valid || realCelebrationActive || !!preview} onClick={() => setPreview({ key: crypto.randomUUID(), count: Number(days) })}>Probar celebración de racha</button>
    {preview && !realCelebrationActive && <StreakCelebration key={preview.key} event={preview} onComplete={() => setPreview(null)} />}
  </section>
}
