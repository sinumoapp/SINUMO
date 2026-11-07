import { useEffect, useState } from 'react'
import { serializeDateOnly } from '../utils/dateOnly'
import { homeTipsForStage } from '../data/numoTips'

export const MOTIVATION_INTERVAL = 15 * 60 * 1000

export default function useHomeClock(stage) {
  const [today, setToday] = useState(() => serializeDateOnly(new Date()))
  const [phraseIndex, setPhraseIndex] = useState(0)
  useEffect(() => {
    const updateDay = () => setToday(serializeDateOnly(new Date()))
    const dayTimer = setInterval(updateDay, 60000)
    const phraseTimer = setInterval(() => setPhraseIndex(index => index + 1), MOTIVATION_INTERVAL)
    window.addEventListener('focus', updateDay)
    return () => { clearInterval(dayTimer); clearInterval(phraseTimer); window.removeEventListener('focus', updateDay) }
  }, [])
  const tips = homeTipsForStage(stage)
  const tip = tips[phraseIndex % tips.length]
  return { today, tip, phrase: tip.title }
}
