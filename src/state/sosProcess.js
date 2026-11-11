export const SOS_DURATION = 800
export const SOS_PHRASES = ['Prueba 1', 'Prueba 2', 'Prueba 3', 'Prueba 4']
export const SOS_TIMING = { phraseEnter: 600, phraseHold: 1500, phraseExit: 600, inhale: 4000, pause: 2000, exhale: 6000, cycles: 3 }
export const idleSos = { phase: 'idle', paused: false, skipPause: false }

// One cancellable timer for the complete sequence; no rendering or persistence rules.
export function createSosProcess(onChange, { schedule = setTimeout, cancel = clearTimeout, now = () => performance.now() } = {}) {
  let state = { ...idleSos }, timer = null, continuation = null, due = 0, remaining = 0, reduced = false, generation = 0, lastAdvance = -Infinity
  const emit = patch => { state = { ...state, ...patch }; onChange(state) }
  const clear = () => { generation++; if (timer !== null) cancel(timer); timer = null }
  const arm = (duration, next) => {
    clear(); continuation = next; remaining = duration
    if (state.paused) return
    due = now() + duration
    const version = generation
    timer = schedule(() => { if (version !== generation) return; timer = null; continuation = null; next() }, duration)
  }
  const breathing = (cycle, breath) => {
    const duration = SOS_TIMING[breath]
    emit({ phase: 'breathing', cycle, breath, duration })
    arm(duration, () => {
      if (breath === 'inhale') breathing(cycle, state.skipPause ? 'exhale' : 'pause')
      else if (breath === 'pause') breathing(cycle, 'exhale')
      else if (cycle < SOS_TIMING.cycles) breathing(cycle + 1, 'inhale')
      else emit({ phase: 'completed' })
    })
  }
  const phrase = (index, step = 'entering') => {
    const duration = step === 'holding' ? SOS_TIMING.phraseHold : reduced ? 0 : step === 'entering' ? SOS_TIMING.phraseEnter : SOS_TIMING.phraseExit
    emit({ phase: 'phrases', phraseIndex: index, phraseStep: step, duration })
    arm(duration, () => {
      if (step === 'entering') phrase(index, 'holding')
      else if (step === 'holding') phrase(index, 'leaving')
      else if (index < SOS_PHRASES.length - 1) phrase(index + 1)
      else breathing(1, 'inhale')
    })
  }
  return {
    getSnapshot: () => state,
    start(origin, reducedMotion = false) {
      if (state.phase !== 'idle') return false
      reduced = reducedMotion
      state = { ...idleSos }; lastAdvance = -Infinity
      emit({ phase: 'entering', origin })
      arm(reduced ? 0 : SOS_DURATION, () => phrase(0))
      return true
    },
    advancePhrase() {
      if (state.phase !== 'phrases' || state.paused || state.phraseStep === 'leaving' || now() - lastAdvance < 900) return false
      lastAdvance = now()
      // Leave gently, cancelling the previous step before scheduling the next.
      phrase(state.phraseIndex, 'leaving')
      return true
    },
    stop() { clear(); continuation = null; state = { ...idleSos }; onChange(state) },
    dispose() { clear(); continuation = null },
    setSkipPause(value) {
      emit({ skipPause: value })
      if (value && state.phase === 'breathing' && state.breath === 'pause') breathing(state.cycle, 'exhale')
    },
    setReducedMotion(value) { reduced = value },
    setPaused(value) {
      if (state.phase === 'idle' || state.phase === 'completed' || value === state.paused) return
      if (value) { remaining = Math.max(0, due - now()); clear(); emit({ paused: true }) }
      else { emit({ paused: false }); if (continuation) arm(remaining, continuation) }
    },
  }
}
