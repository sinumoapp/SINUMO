import { useEffect, useState } from 'react'
import { millisecondsUntilNextLocalDay, serializeDateOnly } from '../utils/dateOnly'
import { homeTipsForStage } from '../data/numoTips'

export const MOTIVATION_INTERVAL = 15 * 60 * 1000

export default function useHomeClock(stage) {
  const [today, setToday] = useState(() => serializeDateOnly(new Date()))
  const [phraseIndex, setPhraseIndex] = useState(0)
  useEffect(() => {
    let dayTimer
    const updateDay = () => {
      clearTimeout(dayTimer)
      const now = new Date()
      setToday(serializeDateOnly(now))
      dayTimer = setTimeout(updateDay, millisecondsUntilNextLocalDay(now))
    }
    updateDay()
    const phraseTimer = setInterval(() => setPhraseIndex(index => index + 1), MOTIVATION_INTERVAL)
    window.addEventListener('focus', updateDay)
    document.addEventListener('visibilitychange', updateDay)
    return () => {
      clearTimeout(dayTimer)
      clearInterval(phraseTimer)
      window.removeEventListener('focus', updateDay)
      document.removeEventListener('visibilitychange', updateDay)
    }
  }, [])
  const tips = homeTipsForStage(stage)
  const tip = tips[phraseIndex % tips.length]
  return { today, tip, phrase: tip.title }
}
