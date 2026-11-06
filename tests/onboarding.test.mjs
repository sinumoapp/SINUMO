import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createOnboardingState, onboardingReducer, isAssessmentValid,
  isInstrumentReady, canContinueProcess, consumptionErrors,
  isConsumptionValid, localDateString,
} from '../src/state/onboarding.js'

const now = new Date(2026, 10, 4, 12)
const validConsumption = { daily: '0', price: '4500', packSize: '20', startYear: '2000', stopped: 'yes', quitDate: '' }
const answer = (state, field, value) => onboardingReducer(state, { type: 'answer', id: 'readiness', field, value })

test('los instrumentos incompletos no pueden completarse ni desbloquear la etapa', () => {
  const state = createOnboardingState()
  for (const id of ['fagerstrom', 'richmond']) {
    assert.equal(isAssessmentValid(id, {}), false)
    assert.equal(onboardingReducer(state, { type: 'completeAssessment', id }).completed[id], false)
  }
  assert.equal(canContinueProcess({ ...state, completed: { fagerstrom: true, richmond: true, readiness: true } }), false)
  assert.equal(onboardingReducer(state, { type: 'continueProcess' }).page, 'process')
})

test('configuración exige fuente, habilitación y puntuaciones', () => {
  const fixture = { approved: true, source: 'fixture-no-clinica', questions: [{ id: 'example', text: 'Campo de prueba', options: [{ value: 'a', label: 'Opción de prueba', score: 0 }] }] }
  assert.equal(isInstrumentReady(fixture), true)
  assert.equal(isInstrumentReady({ ...fixture, source: null }), false)
  assert.equal(isInstrumentReady({ ...fixture, approved: false }), false)
  assert.equal(isInstrumentReady({ ...fixture, expectedQuestions: 6 }), false)
  assert.equal(isInstrumentReady({ ...fixture, questions: [] }), false)
})

test('disposición valida las rutas del algoritmo clásico', () => {
  assert.equal(isAssessmentValid('readiness', {}), false)
  assert.equal(isAssessmentValid('readiness', { situation: 'smoking' }), false)
  assert.equal(isAssessmentValid('readiness', { situation: 'smoking', intention: 'thirty_days' }), false)
  assert.equal(isAssessmentValid('readiness', { situation: 'smoking', intention: 'thirty_days', attempt24h: 'yes' }), true)
  assert.equal(isAssessmentValid('readiness', { situation: 'smoking', intention: 'none' }), true)
  assert.equal(isAssessmentValid('readiness', { situation: 'never' }), true)
  assert.equal(isAssessmentValid('readiness', { situation: 'quit_recent' }), true)
  assert.equal(isAssessmentValid('readiness', { situation: 'unknown' }), false)
})

test('completar, regresar, editar y salir conserva respuestas y retira el ticket', () => {
  let state = answer(createOnboardingState(), 'situation', 'smoking')
  state = answer(state, 'intention', 'none')
  state = onboardingReducer(state, { type: 'completeAssessment', id: 'readiness', evaluatedAt: now.toISOString() })
  assert.equal(state.page, 'process')
  assert.equal(state.completed.readiness, true)
  assert.equal(state.readinessStage, 'precontemplation')
  state = onboardingReducer(state, { type: 'navigate', page: 'readiness' })
  assert.deepEqual(state.answers.readiness, { situation: 'smoking', intention: 'none' })
  state = answer(state, 'intention', 'thirty_days')
  assert.equal(state.completed.readiness, false)
  state = onboardingReducer(state, { type: 'navigate', page: 'process' })
  assert.equal(state.completed.readiness, false)
  assert.equal(state.answers.readiness.intention, 'thirty_days')
  state = answer(state, 'attempt24h', 'yes')
  state = onboardingReducer(state, { type: 'completeAssessment', id: 'readiness', evaluatedAt: now.toISOString() })
  assert.equal(state.completed.readiness, true)
})

test('saltar cada etapa conserva datos y no completa evaluaciones pendientes', () => {
  let state = answer(createOnboardingState(), 'situation', 'smoking')
  state = onboardingReducer(state, { type: 'skip' })
  assert.equal(state.page, 'consumption')
  assert.equal(state.skipped.process, true)
  assert.deepEqual(state.completed, { fagerstrom: false, richmond: false, readiness: false })
  state = onboardingReducer(state, { type: 'consumption', field: 'price', value: '6500' })
  state = onboardingReducer(state, { type: 'skip' })
  assert.equal(state.page, 'personalization')
  assert.equal(state.skipped.consumption, true)
  assert.equal(state.consumption.price, '6500')
  assert.equal(state.answers.readiness.situation, 'smoking')
  assert.equal(state.consumptionCompleted, false)
})

test('consumo permite cero cigarrillos y fecha vacía, incluso si ya dejó de fumar', () => {
  assert.equal(isConsumptionValid(validConsumption, now), true)
  assert.equal(isConsumptionValid({ ...validConsumption, stopped: '' }, now), true)
  assert.equal(isConsumptionValid({ ...validConsumption, stopped: 'no' }, now), true)
  for (const field of ['daily', 'price', 'packSize', 'startYear']) {
    assert.ok(consumptionErrors({ ...validConsumption, [field]: '' }, now)[field])
    assert.ok(consumptionErrors({ ...validConsumption, [field]: '-1' }, now)[field])
  }
  assert.ok(consumptionErrors({ ...validConsumption, price: '0' }, now).price)
  assert.ok(consumptionErrors({ ...validConsumption, packSize: '0' }, now).packSize)
  assert.ok(consumptionErrors({ ...validConsumption, daily: '1.5' }, now).daily)
  assert.ok(consumptionErrors({ ...validConsumption, startYear: '2027' }, now).startYear)
  assert.equal(isConsumptionValid({ ...validConsumption, startYear: '2026' }, now), true)
})

test('fecha valida el calendario y el día local, sin inventar una fecha', () => {
  assert.equal(localDateString(now), '2026-11-04')
  assert.equal(isConsumptionValid({ ...validConsumption, quitDate: '2026-11-04' }, now), true)
  assert.ok(consumptionErrors({ ...validConsumption, quitDate: '2026-11-05' }, now).quitDate)
  assert.ok(consumptionErrors({ ...validConsumption, quitDate: '2026-02-30' }, now).quitDate)
  assert.ok(consumptionErrors({ ...validConsumption, quitDate: 'invalid' }, now).quitDate)
})

test('el reducer bloquea consumo incompleto y conserva datos tras personalización y regreso', () => {
  let state = createOnboardingState()
  assert.equal(onboardingReducer(state, { type: 'completeConsumption' }).page, 'process')
  for (const [field, value] of Object.entries(validConsumption)) state = onboardingReducer(state, { type: 'consumption', field, value })
  state = onboardingReducer(state, { type: 'completeConsumption' })
  assert.equal(state.page, 'personalization')
  assert.equal(state.consumptionCompleted, true)
  state = onboardingReducer(state, { type: 'navigate', page: 'consumption' })
  assert.deepEqual(state.consumption, validConsumption)
  state = onboardingReducer(state, { type: 'consumption', field: 'price', value: '' })
  assert.equal(state.consumptionCompleted, false)
})
