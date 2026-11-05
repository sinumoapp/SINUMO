import test from 'node:test'
import assert from 'node:assert/strict'
import { createPageTransition, TRANSITION_MS } from '../src/state/pageTransition.js'
import { createOnboardingState, onboardingReducer } from '../src/state/onboarding.js'

function clock() {
  let time = 0, id = 0
  const timers = new Map()
  return {
    schedule(fn, delay) { const key = ++id; timers.set(key, { fn, at: time + delay }); return key },
    cancel(key) { timers.delete(key) },
    tick(ms) {
      const end = time + ms
      while (true) {
        const next = [...timers].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0]
        if (!next) break
        timers.delete(next[0]); time = next[1].at; next[1].fn()
      }
      time = end
    },
    get pending() { return timers.size },
  }
}

test('fade-out antes del cambio, fade-in después, bloqueo de pulsaciones y respuestas conservadas', () => {
  const timer = clock(), phases = []
  let state = onboardingReducer(createOnboardingState(), { type: 'answer', id: 'readiness', field: 'situation', value: 'smoking' })
  const answers = state.answers
  const transition = createPageTransition(phase => phases.push(phase), timer.schedule, timer.cancel)
  const navigate = page => transition.navigate(() => { state = onboardingReducer(state, { type: 'navigate', page }) })
  assert.equal(navigate('readiness'), true)
  assert.equal(navigate('consumption'), false)
  assert.equal(state.page, 'process')
  timer.tick(TRANSITION_MS - 1)
  assert.equal(state.page, 'process')
  timer.tick(1)
  assert.equal(state.page, 'readiness')
  assert.equal(navigate('consumption'), false)
  timer.tick(TRANSITION_MS)
  assert.deepEqual(phases, ['leaving', 'entering', 'idle'])
  assert.equal(state.answers, answers)
  assert.equal(navigate('process'), true)
  timer.tick(2 * TRANSITION_MS)
  assert.equal(state.page, 'process')
})

test('reducir movimiento durante la salida confirma una sola navegación y cancela temporizadores', () => {
  const timer = clock(), phases = []
  const transition = createPageTransition(phase => phases.push(phase), timer.schedule, timer.cancel)
  let commits = 0
  transition.navigate(() => commits++)
  transition.setReducedMotion(true)
  assert.equal(commits, 1)
  assert.equal(timer.pending, 0)
  timer.tick(1000)
  assert.equal(commits, 1)
  assert.equal(phases.at(-1), 'idle')
})

test('movimiento reducido navega inmediatamente sin doble activación en el mismo evento', () => {
  const timer = clock()
  const transition = createPageTransition(() => {}, timer.schedule, timer.cancel)
  transition.setReducedMotion(true)
  let commits = 0
  transition.navigate(() => commits++)
  assert.equal(commits, 1)
  assert.equal(transition.navigate(() => commits++), false)
  timer.tick(0)
  assert.equal(commits, 1)
  assert.equal(transition.navigate(() => commits++), true)
  transition.dispose()
  assert.equal(timer.pending, 0)
})

test('desmontar cancela el avance pendiente', () => {
  const timer = clock()
  let commits = 0
  const transition = createPageTransition(() => {}, timer.schedule, timer.cancel)
  transition.navigate(() => commits++)
  transition.dispose()
  timer.tick(1000)
  assert.equal(commits, 0)
  assert.equal(timer.pending, 0)
})

test('preguntas de disposición usan 200 ms por fase y un bloqueo síncrono', () => {
  const timer = clock(), phases = []
  let state = onboardingReducer(createOnboardingState(), { type: 'navigate', page: 'readiness' })
  const transition = createPageTransition((phase, duration) => phases.push([phase, duration]), timer.schedule, timer.cancel)
  const choose = (field, value, view) => {
    if (transition.isBusy()) return
    state = onboardingReducer(state, { type: 'answer', id: 'readiness', field, value })
    transition.navigate(() => { state = onboardingReducer(state, { type: 'readinessNavigate', view }) }, 200)
  }
  choose('situation', 'smoking', 'intention')
  choose('situation', 'never', 'result')
  assert.equal(state.answers.readiness.situation, 'smoking')
  assert.equal(state.readinessView, 'situation')
  timer.tick(199)
  assert.equal(state.readinessView, 'situation')
  timer.tick(1)
  assert.equal(state.readinessView, 'intention')
  assert.equal(transition.isBusy(), true)
  timer.tick(200)
  assert.equal(transition.isBusy(), false)
  assert.deepEqual(phases, [['leaving', 200], ['entering', 200], ['idle', 200]])
  assert.deepEqual(state.answers.readiness, { situation: 'smoking' })
})

test('disposición sin movimiento cambia inmediatamente y rechaza otra pulsación rápida', () => {
  const timer = clock()
  const transition = createPageTransition(() => {}, timer.schedule, timer.cancel)
  transition.setReducedMotion(true)
  let view = 'situation'
  transition.navigate(() => { view = 'intention' }, 200, 200)
  assert.equal(view, 'intention')
  timer.tick(100)
  assert.equal(transition.navigate(() => { view = 'result' }, 200, 200), false)
  assert.equal(view, 'intention')
  timer.tick(100)
  assert.equal(transition.isBusy(), false)
  transition.dispose()
  assert.equal(timer.pending, 0)
})
