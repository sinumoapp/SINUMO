import test from 'node:test'
import assert from 'node:assert/strict'
import { classifyReadiness, updateReadinessAnswers, nextReadinessView, previousReadinessView, readinessEntryView, readinessConflicts } from '../src/state/readiness.js'
import { createOnboardingState, onboardingReducer } from '../src/state/onboarding.js'

const now = new Date(2026, 10, 4, 12)
const evaluatedAt = now.toISOString()
const answer = (state, field, value) => onboardingReducer(state, { type: 'answer', id: 'readiness', field, value })
const complete = state => onboardingReducer(state, { type: 'completeAssessment', id: 'readiness', evaluatedAt })

const cases = [
  [{ situation: 'smoking', intention: 'none' }, 'precontemplation'],
  [{ situation: 'smoking', intention: 'six_months' }, 'contemplation'],
  [{ situation: 'smoking', intention: 'thirty_days', attempt24h: 'no' }, 'contemplation'],
  [{ situation: 'smoking', intention: 'thirty_days', attempt24h: 'yes' }, 'preparation'],
  [{ situation: 'quit_recent' }, 'action'],
  [{ situation: 'quit_long' }, 'maintenance'],
  [{ situation: 'never' }, 'not_applicable'],
]

for (const [answers, stage] of cases) {
  test(`clasifica y guarda ${stage} con respuestas separadas y fecha de evaluación`, () => {
    const frozen = Object.freeze({ ...answers })
    assert.equal(classifyReadiness(frozen), stage)
    let state = createOnboardingState()
    const consumption = state.consumption, otherResults = state.results
    for (const [field, value] of Object.entries(answers)) state = answer(state, field, value)
    assert.equal(state.readinessStage, null)
    state = complete(state)
    assert.deepEqual(state.answers.readiness, answers)
    assert.equal(state.readinessStage, stage)
    assert.equal(state.readinessEvaluatedAt, evaluatedAt)
    assert.equal(state.completed.readiness, true)
    assert.equal(state.page, 'process')
    assert.equal(state.consumption, consumption)
    assert.equal(state.results, otherResults)
    state = onboardingReducer(state, { type: 'navigate', page: 'readiness' })
    assert.equal(state.readinessView, 'result')
  })
}

test('información insuficiente, antigua o incoherente es indeterminada y no se completa', () => {
  for (const answers of [{}, { smoking: 'yes', intention: 'no' }, { situation: 'unknown' }, { situation: 'smoking' }, { situation: 'smoking', intention: 'thirty_days' }, { situation: 'smoking', intention: 'none', attempt24h: 'yes' }, { situation: 'never', intention: 'thirty_days' }]) {
    assert.equal(classifyReadiness(answers), 'indeterminate')
    const state = { ...createOnboardingState(), answers: { ...createOnboardingState().answers, readiness: answers } }
    assert.equal(complete(state).completed.readiness, false)
  }
})

test('cada respuesta determina su siguiente pregunta, sin un total fijo de preguntas', () => {
  assert.equal(nextReadinessView('situation', 'smoking'), 'intention')
  for (const value of ['quit_recent', 'quit_long', 'never']) assert.equal(nextReadinessView('situation', value), 'result')
  assert.equal(nextReadinessView('intention', 'thirty_days'), 'attempt24h')
  for (const value of ['six_months', 'none']) assert.equal(nextReadinessView('intention', value), 'result')
  for (const value of ['yes', 'no']) assert.equal(nextReadinessView('attempt24h', value), 'result')
})

test('Atrás recorre la rama anterior y no modifica las respuestas', () => {
  assert.equal(previousReadinessView('situation', {}), null)
  assert.equal(previousReadinessView('intention', {}), 'situation')
  assert.equal(previousReadinessView('attempt24h', {}), 'intention')
  for (const [answers] of cases) {
    const snapshot = { ...answers }
    const expected = answers.situation !== 'smoking' ? 'situation' : answers.intention === 'thirty_days' ? 'attempt24h' : 'intention'
    assert.equal(previousReadinessView('result', answers), expected)
    assert.deepEqual(answers, snapshot)
  }
})

test('editar poda las ramas obsoletas, invalida el ticket y recalcula al completar', () => {
  let state = createOnboardingState()
  state = answer(state, 'situation', 'smoking')
  state = answer(state, 'intention', 'thirty_days')
  state = answer(state, 'attempt24h', 'yes')
  state = complete(state)
  assert.equal(state.readinessStage, 'preparation')
  state = answer(state, 'intention', 'six_months')
  assert.deepEqual(state.answers.readiness, { situation: 'smoking', intention: 'six_months' })
  assert.equal(state.readinessStage, null)
  assert.equal(state.readinessEvaluatedAt, null)
  assert.equal(state.completed.readiness, false)
  state = complete(state)
  assert.equal(state.readinessStage, 'contemplation')
  state = answer(state, 'situation', 'quit_recent')
  assert.deepEqual(state.answers.readiness, { situation: 'quit_recent' })
  assert.equal(complete(state).readinessStage, 'action')
  state = answer(state, 'situation', 'smoking')
  assert.deepEqual(state.answers.readiness, { situation: 'smoking' })
  assert.equal(complete(state).completed.readiness, false)
})

test('respuestas fuera de la ruta no se aceptan y responder lo mismo conserva datos', () => {
  const answers = Object.freeze({ situation: 'smoking', intention: 'thirty_days', attempt24h: 'no' })
  assert.equal(updateReadinessAnswers(answers, 'intention', 'thirty_days'), answers)
  assert.equal(updateReadinessAnswers(answers, 'unknown', 'yes'), answers)
  assert.equal(updateReadinessAnswers(answers, 'situation', 'unknown'), answers)
  const never = { situation: 'never' }
  assert.equal(updateReadinessAnswers(never, 'attempt24h', 'yes'), never)
  assert.equal(readinessEntryView({}, false), 'situation')
  assert.equal(readinessEntryView({ situation: 'smoking' }, false), 'intention')
  assert.equal(readinessEntryView({ situation: 'smoking', intention: 'thirty_days' }, false), 'attempt24h')
})

test('la fecha de evaluación se exige al guardar y nunca se inventa en el clasificador', () => {
  const state = answer(createOnboardingState(), 'situation', 'never')
  for (const stamp of [undefined, '', 'invalid']) {
    assert.equal(onboardingReducer(state, { type: 'completeAssessment', id: 'readiness', evaluatedAt: stamp }).completed.readiness, false)
  }
})

test('los conflictos se advierten sin corregir ni clasificar desde otros formularios', () => {
  assert.equal(readinessConflicts({ situation: 'smoking' }, { stopped: 'yes' }, now).length, 1)
  assert.equal(readinessConflicts({ situation: 'quit_recent' }, { stopped: 'no' }, now).length, 1)
  assert.equal(readinessConflicts({ situation: 'never' }, { daily: '5' }, now).length, 1)
  assert.equal(readinessConflicts({ situation: 'never' }, {}, now, { cigarettes: 'thirtyOneOrMore' }).length, 1)
  assert.equal(readinessConflicts({ situation: 'never' }, { daily: '0' }, now).length, 0)
  // Una cantidad habitual histórica no contradice haber abandonado.
  assert.equal(readinessConflicts({ situation: 'quit_recent' }, { stopped: 'yes', daily: '20' }, now).length, 0)
  const values = Object.freeze({ stopped: 'yes', quitDate: '2026-05-04' })
  assert.equal(readinessConflicts({ situation: 'quit_long' }, values, now).length, 0)
  assert.equal(readinessConflicts({ situation: 'quit_recent' }, values, now).length, 1)
  assert.equal(readinessConflicts({ situation: 'quit_recent' }, { stopped: 'yes', quitDate: '2026-05-05' }, now).length, 0)
  assert.equal(readinessConflicts({ situation: 'quit_recent' }, { stopped: 'yes', quitDate: '2027-01-01' }, now).length, 1)
})
