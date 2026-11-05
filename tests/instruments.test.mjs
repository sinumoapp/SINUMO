import test from 'node:test'
import assert from 'node:assert/strict'
import { instruments } from '../src/data/instruments.js'
import { scoreAssessment, classifyFagerstrom, createOnboardingState, onboardingReducer, canContinueProcess } from '../src/state/onboarding.js'

function answersAt(id, maximum) {
  return Object.fromEntries(instruments[id].questions.map(q => [q.id, q.options.reduce((a, b) => (maximum ? b.score > a.score : b.score < a.score) ? b : a).value]))
}

for (const id of ['fagerstrom', 'richmond']) {
  test(`${id}: mínimo 0, máximo 10, respuestas incompletas o desconocidas no puntúan`, () => {
    assert.equal(scoreAssessment(id, answersAt(id, false)).score, 0)
    assert.equal(scoreAssessment(id, answersAt(id, true)).score, 10)
    assert.equal(scoreAssessment(id, {}), null)
    const invalid = answersAt(id, false)
    invalid[instruments[id].questions[0].id] = 'unknown'
    assert.equal(scoreAssessment(id, invalid), null)
  })
  test(`${id}: todas las combinaciones puntúan entre 0 y 10`, () => {
    let combinations = [{}]
    for (const question of instruments[id].questions) combinations = combinations.flatMap(answers => question.options.map(option => ({ ...answers, [question.id]: option.value })))
    for (const answers of combinations) {
      const result = scoreAssessment(id, answers)
      assert.ok(Number.isInteger(result.score) && result.score >= 0 && result.score <= 10)
      if (id === 'richmond') assert.equal(result.classification, null)
    }
  })
}

test('Fagerström: todos los límites de clasificación corresponden a la referencia', () => {
  const expected = ['muy baja', 'muy baja', 'muy baja', 'baja', 'baja', 'moderada', 'alta', 'alta', 'muy alta', 'muy alta', 'muy alta']
  expected.forEach((label, score) => assert.equal(classifyFagerstrom(score), `Dependencia ${label}`))
  for (const score of [-1, 11, 1.5, null, NaN]) assert.equal(classifyFagerstrom(score), null)
})

test('Fagerström: conserva el solapamiento de 20 y el orden de tiempos con puntajes inversos', () => {
  const [daily, time] = instruments.fagerstrom.questions
  assert.deepEqual(daily.options.map(o => o.label), ['10 o menos', '11 a 20', '20 a 30', '31 a más'])
  assert.deepEqual(time.options.map(o => o.score), [3, 2, 1, 0])
  assert.deepEqual(time.options.map(o => o.label), ['Menos de 15 minutos', 'Cerca de 30 minutos', 'Cerca de 60 minutos', 'Más de 60 minutos'])
})

test('completar y editar recalcula resultados separados, habilita la etapa y no altera consumo', () => {
  let state = createOnboardingState()
  const consumption = state.consumption
  for (const id of ['fagerstrom', 'richmond']) {
    const answers = answersAt(id, true)
    for (const [field, value] of Object.entries(answers)) state = onboardingReducer(state, { type: 'answer', id, field, value })
    state = onboardingReducer(state, { type: 'completeAssessment', id })
    assert.equal(state.completed[id], true)
    assert.equal(state.results[id].score, 10)
    assert.deepEqual(state.answers[id], answers)
  }
  state = onboardingReducer(state, { type: 'answer', id: 'readiness', field: 'situation', value: 'smoking' })
  state = onboardingReducer(state, { type: 'answer', id: 'readiness', field: 'intention', value: 'none' })
  state = onboardingReducer(state, { type: 'completeAssessment', id: 'readiness', evaluatedAt: '2026-11-04T12:00:00.000Z' })
  assert.equal(canContinueProcess(state), true)
  assert.equal(onboardingReducer(state, { type: 'continueProcess' }).page, 'consumption')
  state = onboardingReducer(state, { type: 'answer', id: 'fagerstrom', field: 'cigarettes', value: '' })
  assert.equal(state.completed.fagerstrom, false)
  assert.equal(state.results.fagerstrom, null)
  assert.equal(canContinueProcess(state), false)
  state = onboardingReducer(state, { type: 'answer', id: 'fagerstrom', field: 'cigarettes', value: 'tenOrLess' })
  state = onboardingReducer(state, { type: 'completeAssessment', id: 'fagerstrom' })
  assert.equal(state.results.fagerstrom.score, 7)
  assert.equal(state.results.fagerstrom.classification, 'Dependencia alta')
  assert.equal(state.consumption, consumption)
})
