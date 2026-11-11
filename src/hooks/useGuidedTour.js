import { useCallback, useEffect, useRef, useState } from 'react'
import { canAutoStartTour, tourKey } from '../state/guidedTours'
import { tourTarget, visibleTourTarget } from '../utils/tourGeometry'

const blocked = () => document.hidden || document.body.dataset.guidedTourActive === 'true' || Boolean(document.querySelector('dialog[open], .achievement-celebration-layer, .streak-celebration, .numoneda-reward, .sos-experience, .sos-transition'))

export default function useGuidedTour({ tour, eligible, ready, history, automatic, onStatus, scopeRef }) {
  const [session, setSession] = useState(null)
  const attempted = useRef(false), opener = useRef(null), opening = useRef(false)
  const start = useCallback((manual = false, openerElement = null) => {
    if (!eligible || !ready || opening.current || blocked()) return false
    const targets = tour.steps.map(step => visibleTourTarget(tourTarget(step.target, scopeRef.current)))
    if (!(manual ? targets.some(Boolean) : targets.every(Boolean))) return false
    attempted.current = true; opening.current = true
    opener.current = manual ? openerElement ?? document.activeElement : null
    setSession({ key: tourKey(tour) })
    onStatus(tour, 'in-progress').catch(() => {})
    return true
  }, [eligible, ready, tour, scopeRef, onStatus])

  useEffect(() => {
    if (!eligible || session || attempted.current || !ready || !canAutoStartTour(tour, history, automatic)) return
    // Wait for Home's staggered entry and queued celebrations. This timer exists
    // only while an unseen tour is waiting; no permanent observers are installed.
    let timer, attempts = 0
    const check = () => {
      if (start()) return
      if (!blocked() && ++attempts >= 30) { attempted.current = true; return }
      timer = setTimeout(check, 300)
    }
    timer = setTimeout(check, 950)
    return () => clearTimeout(timer)
  }, [eligible, ready, session, tour, history, automatic, start])

  useEffect(() => {
    if (eligible || !session) return
    const timer = setTimeout(() => { opening.current = false; setSession(null) }, 0)
    return () => clearTimeout(timer)
  }, [eligible, session])

  const interrupt = useCallback(() => { opening.current = false; setSession(null) }, [])
  const finish = useCallback(status => {
    if (!opening.current) return
    opening.current = false; setSession(null)
    onStatus(tour, status).catch(() => {})
  }, [onStatus, tour])
  return { active: Boolean(session && eligible), start, finish, interrupt, openerRef: opener }
}
