export const FLAME_TIMING = { tap: 1900, celebrate: 3000, reduced: 120, presentation: 3300 }

// Presentation only. No store, streak calculations, rewards or persistence.
export function createFlameMotion(onChange, { schedule = setTimeout, cancel = clearTimeout } = {}) {
  let mode = 'idle', timer = null, generation = 0, lastCelebration = null, reduced = false, tapDisabled = false
  const clear = () => { generation++; if (timer !== null) cancel(timer); timer = null }
  const emit = value => { mode = value; onChange(value) }
  const finishAfter = duration => {
    clear()
    const version = generation
    timer = schedule(() => { if (version !== generation) return; timer = null; emit('idle') }, duration)
  }
  return {
    getSnapshot: () => mode,
    play(request, key = null) {
      if (!['tap', 'celebrate'].includes(request) || mode === 'celebrate') return false
      if (request === 'tap' && (tapDisabled || mode === 'tap')) return false
      if (request === 'celebrate' && key !== null && key === lastCelebration) return false
      if (request === 'celebrate') lastCelebration = key
      clear(); emit(request)
      finishAfter(reduced ? FLAME_TIMING.reduced : FLAME_TIMING[request])
      return true
    },
    setTapDisabled(value) {
      tapDisabled = value
      if (value && mode === 'tap') { clear(); emit('idle') }
    },
    setReducedMotion(value) {
      if (value === reduced) return
      reduced = value
      if (value && mode !== 'idle') finishAfter(FLAME_TIMING.reduced)
    },
    dispose() { clear(); mode = 'idle'; lastCelebration = null },
  }
}
