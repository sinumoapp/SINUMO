import test from 'node:test'
import assert from 'node:assert/strict'
import { unitPrice, cigarettesAvoided, estimatedSavings, dailyConsumption, trackingSummary, reductionStreak, confirmedAbstinenceDays, previousLocalDay, prepareDailyRecord, recordErrors } from '../src/state/tracking.js'

const today = '2026-11-05', start = '2026-11-01'
const period = { id: 'p1', validFrom: start, daily: 10, price: 5000, packSize: 20 }
const record = (date, total, status = 'confirmed') => ({ date, total, status, closed: status === 'confirmed', confirmedAt: status === 'confirmed' ? `${date}T23:00:00Z` : null, referenceId: 'p1' })

test('fórmulas: 10-9=1, 10-12=0, cero confirmado=10 y precio unitario 250', () => {
  assert.equal(cigarettesAvoided(10, 9), 1)
  assert.equal(cigarettesAvoided(10, 12), 0)
  assert.equal(cigarettesAvoided(10, 0), 10)
  assert.equal(unitPrice(5000, 20), 250)
  assert.equal(estimatedSavings(4, 5000, 20), 1000)
  assert.equal(dailyConsumption({ total: 0 }), 0)
  assert.equal(dailyConsumption(undefined), null)
})

test('datos inválidos, referencia cero y división por cero no generan resultados inventados', () => {
  for (const baseline of [0, null, -1, '10']) assert.equal(cigarettesAvoided(baseline, 0), null)
  for (const size of [0, null, -2, 1.5]) assert.equal(unitPrice(5000, size), null)
  assert.equal(unitPrice(0, 20), null)
  assert.equal(estimatedSavings(null, 5000, 20), null)
  assert.equal(trackingSummary([], [period], start, today).avoided, null)
})

test('días vacíos, pendientes, futuros o anteriores al seguimiento no suman', () => {
  const data = [record('2026-11-04', 9), record(today, 0, 'pending'), record('2026-11-06', 0), record('2020-01-01', 0)]
  const summary = trackingSummary(data, [period], start, today)
  assert.equal(summary.avoided, 1)
  assert.equal(summary.savings, 250)
  assert.equal(summary.confirmedDays, 1)
  assert.equal(summary.abstinenceDays, 0)
})

test('racha local: consecutivos reducidos suman; igualdad, huecos y pendientes interrumpen', () => {
  const a = record('2026-11-04', 8), b = record(today, 6)
  assert.equal(reductionStreak([a, b], [period], start, today).count, 2)
  assert.equal(reductionStreak([record('2026-11-04', 10), b], [period], start, today).count, 1)
  assert.equal(reductionStreak([record('2026-11-03', 8), b], [period], start, today).count, 1)
  assert.equal(reductionStreak([record('2026-11-04', 8, 'pending'), b], [period], start, today).count, 1)
  assert.equal(reductionStreak([a, record(today, 10)], [period], start, today).count, 0)
  assert.equal(reductionStreak([a, record(today, 2, 'pending')], [period], start, today).count, 1)
})

test('variante sin fumar solo si toda la racha confirmada es cero; no es tiempo clínico', () => {
  const zero = [record('2026-11-04', 0), record(today, 0)]
  assert.equal(reductionStreak(zero, [period], start, today).allZero, true)
  assert.equal(reductionStreak([record('2026-11-04', 1), record(today, 0)], [period], start, today).allZero, false)
  assert.equal(confirmedAbstinenceDays(zero, start, today), 2)
})

test('ediciones y duplicados por fecha recalculan sin sumar el total dos veces', () => {
  const old = record(today, 9)
  const edited = record(today, 0)
  assert.equal(trackingSummary([old, edited], [period], start, today).avoided, 10)
  assert.equal(trackingSummary([old, edited], [period], start, today).savings, 2500)
  assert.equal(trackingSummary([record(today, 12)], [period], start, today).avoided, 0)
})

test('período de precio posterior no reescribe ahorro histórico', () => {
  const newer = { id: 'p2', validFrom: today, daily: 10, price: 10000, packSize: 20 }
  const summary = trackingSummary([record('2026-11-04', 6)], [period, newer], start, today)
  assert.equal(summary.savings, 1000)
})

test('registro reemplaza total, conserva referencia, valida fecha y no agrega episodios', () => {
  const values = { date: today, total: '9', time: '08:30', trigger: 'other', triggerNote: '  Ejemplo ficticio  ' }
  const prepared = prepareDailyRecord(values, null, [period], { trackingStartedOn: start }, true, new Date(2026, 10, 5, 12))
  assert.equal(prepared.total, 9)
  assert.equal(prepared.mode, 'daily_total')
  assert.equal(prepared.closed, true)
  assert.equal(prepared.triggerNote, 'Ejemplo ficticio')
  const next = prepareDailyRecord({ ...values, total: '0' }, prepared, [], { trackingStartedOn: start }, false, new Date(2026, 10, 5, 12))
  assert.equal(next.total, 0)
  assert.equal(next.referenceId, 'p1')
  assert.equal(next.confirmedAt, null)
  assert.equal(next.time, null)
  assert.ok(recordErrors({ ...values, date: '2026-11-06' }, start, today).date)
  assert.ok(recordErrors({ ...values, total: '' }, start, today).total)
  assert.ok(recordErrors({ ...values, total: '-1' }, start, today).total)
  assert.ok(recordErrors({ ...values, total: '1.5' }, start, today).total)
})

test('días civiles son consecutivos en límites de mes y cambios de hora', () => {
  assert.equal(previousLocalDay('2026-09-07'), '2026-09-06')
  assert.equal(previousLocalDay('2026-04-06'), '2026-04-05')
  assert.equal(previousLocalDay('2024-03-01'), '2024-02-29')
})
