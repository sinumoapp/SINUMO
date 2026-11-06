import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { parseDateOnly, serializeDateOnly, isAllowedDateOnly, formatDateOnly } from '../src/utils/dateOnly.js'
import { createOnboardingState, onboardingReducer, isConsumptionValid } from '../src/state/onboarding.js'

test('fechas reales y bisiestas se conservan; fechas inválidas no se aceptan', () => {
  for (const value of ['2024-02-29', '2026-11-05', '2026-09-06', '2026-04-05']) {
    assert.equal(serializeDateOnly(parseDateOnly(value)), value)
    assert.equal(parseDateOnly(value).getHours(), 12)
  }
  for (const value of ['', undefined, '2026-02-29', '2026-02-30', '2026-13-01', '2026-00-01', '2026-01-00', '05/11/2026', 'invalid']) assert.equal(parseDateOnly(value), undefined)
  assert.equal(serializeDateOnly(new Date(NaN)), '')
})

test('fecha máxima es inclusiva y el formato visible usa español de Chile', () => {
  assert.equal(isAllowedDateOnly('2026-11-05', '2026-11-05'), true)
  assert.equal(isAllowedDateOnly('2026-11-04', '2026-11-05'), true)
  assert.equal(isAllowedDateOnly('2026-11-06', '2026-11-05'), false)
  assert.equal(isAllowedDateOnly('2026-02-30', '2026-11-05'), false)
  assert.equal(isAllowedDateOnly('', '2026-11-05'), false)
  assert.equal(formatDateOnly('2026-11-05'), '5 de noviembre de 2026')
})

test('serialización no cambia de día entre zonas horarias ni en cambios de hora', () => {
  const moduleUrl = new URL('../src/utils/dateOnly.js', import.meta.url).href
  for (const zone of ['America/Santiago', 'Pacific/Auckland', 'Pacific/Honolulu', 'UTC']) {
    const source = `import {parseDateOnly,serializeDateOnly} from ${JSON.stringify(moduleUrl)};console.log(JSON.stringify(['2026-09-06','2026-04-05','2024-02-29'].map(v=>serializeDateOnly(parseDateOnly(v)))))`
    const output = execFileSync(process.execPath, ['--input-type=module', '-e', source], { env: { ...process.env, TZ: zone }, encoding: 'utf8' })
    assert.deepEqual(JSON.parse(output), ['2026-09-06', '2026-04-05', '2024-02-29'])
  }
})

test('campo vacío sigue siendo opcional y el reducer conserva la fecha al regresar', () => {
  let state = createOnboardingState()
  const values = { daily: '0', price: '4500', startYear: '2000', packSize: '20', stopped: 'yes', quitDate: '' }
  assert.equal(isConsumptionValid(values), true)
  for (const [field, value] of Object.entries(values)) state = onboardingReducer(state, { type: 'consumption', field, value })
  state = onboardingReducer(state, { type: 'consumption', field: 'quitDate', value: '2020-01-15' })
  state = onboardingReducer(state, { type: 'completeConsumption' })
  assert.equal(state.page, 'personalization')
  state = onboardingReducer(state, { type: 'navigate', page: 'consumption' })
  assert.equal(state.consumption.quitDate, '2020-01-15')
  state = onboardingReducer(state, { type: 'consumption', field: 'quitDate', value: '' })
  assert.equal(isConsumptionValid(state.consumption), true)
})
