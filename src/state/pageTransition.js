export const TRANSITION_MS = 225

// Controlador independiente de las respuestas: solo difiere la navegación.
// Las funciones de reloj se pueden sustituir para probar carreras sin esperar.
export function createPageTransition(onPhase, schedule = setTimeout, cancel = clearTimeout) {
  let timer = null
  let pending = null
  let locked = false
  let reducedMotion = false
  let duration = TRANSITION_MS
  const clearTimer = () => { if (timer !== null) cancel(timer); timer = null }
  const finish = () => { clearTimer(); locked = false; onPhase('idle', duration) }

  return {
    isBusy() { return locked },
    navigate(action, durationMs = TRANSITION_MS, reducedGuardMs = 0) {
      if (locked) return false
      duration = durationMs
      if (reducedMotion) {
        // Actualización inmediata sin animación; bloqueo breve configurable
        // para no interpretar un doble clic como dos respuestas distintas.
        locked = true
        onPhase('entering', duration)
        timer = schedule(finish, reducedGuardMs)
        action()
        return true
      }
      locked = true
      pending = action
      onPhase('leaving', duration)
      timer = schedule(() => {
        const commit = pending
        pending = null
        onPhase('entering', duration)
        timer = schedule(finish, duration)
        commit?.()
      }, duration)
      return true
    },
    setReducedMotion(value) {
      reducedMotion = value
      if (value && locked) {
        const commit = pending
        pending = null
        clearTimer()
        commit?.()
        finish()
      }
    },
    dispose() { clearTimer(); pending = null; locked = false },
  }
}
