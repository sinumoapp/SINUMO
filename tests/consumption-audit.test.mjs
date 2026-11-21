import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { validateBackupPayload } from '../src/state/backupSchema.js'
import { decryptBackup, encryptBackup } from '../src/services/backupCrypto.js'
import { emotionCalendarDay } from '../src/state/emotionCalendar.js'
import { getDailyProgress, getSavingsProgress } from '../src/state/progress.js'
import { prepareDailyRecord, trackingSummary } from '../src/state/tracking.js'
import { backupFixture } from './backup-fixture.mjs'

const today = '2026-02-07'
const metadata = { trackingStartedOn: '2026-02-03' }
const periods = [{ id: 'audit', validFrom: '2026-02-03', daily: 10, price: 5000, packSize: 20 }]
const now = new Date(2026, 1, 7, 12)
const makeRecord = (date, total, confirmed = true, existing = null) =>
  prepareDailyRecord({ date, total }, existing, periods, metadata, confirmed, now)
const calendar = (data, date) => emotionCalendarDay(data.records, date, data.episodes, { start: data.metadata.trackingStartedOn, today })
const summary = data => trackingSummary(data.records, data.periods, data.metadata.trackingStartedOn, today)

test('consumo, calendario y ahorro distinguen cero, positivo, pendiente, exceso y ausencia', () => {
  const data = { metadata, periods, records: [
    makeRecord('2026-02-03', 12),
    makeRecord('2026-02-04', 0, false),
    makeRecord('2026-02-06', 3),
    makeRecord(today, 0),
  ] }
  const daily = getDailyProgress(data, today).days.slice(-5)
  assert.deepEqual(daily.map(day => [day.status, day.total]), [
    ['confirmed', 12], ['pending', null], ['missing', null], ['confirmed', 3], ['confirmed', 0],
  ])
  for (const day of daily) {
    const observed = calendar(data, day.date)
    assert.equal(observed.status, day.status)
    assert.equal(observed.total, day.total)
    assert.equal(observed.confirmedZero, day.total === 0)
  }
  const savings = getSavingsProgress(data, today)
  assert.deepEqual(savings.days.slice(-5).map(day => day.savings), [0, null, null, 1750, 2500])
  assert.deepEqual(savings.total, summary(data))
  assert.equal(savings.period.avoided, 17)
  assert.equal(savings.period.savings, 4250)
  assert.equal(savings.total.abstinenceDays, 1)
  assert.equal(savings.total.streak.count, 2)
  for (const field of ['price', 'packSize']) {
    const incomplete = { ...data, periods: [{ ...periods[0], [field]: null }] }
    assert.equal(summary(incomplete).savings, null)
    assert.equal(getSavingsProgress(incomplete, today).period.savings, null)
    assert.equal(summary(incomplete).avoided, 17)
    assert.equal(summary(incomplete).streak.count, 2)
  }
})

test('la edición más reciente prevalece sin duplicados y retirar un registro recalcula todos los selectores', () => {
  const original = makeRecord(today, 9)
  const edited = { ...makeRecord(today, 0, true, original), updatedAt: new Date(2026, 1, 7, 13).toISOString() }
  const previous = makeRecord('2026-02-06', 5)
  const data = { metadata, periods, records: [edited, previous, original] }
  assert.equal(summary(data).confirmedDays, 2)
  assert.equal(summary(data).avoided, 15)
  assert.equal(summary(data).streak.count, 2)
  assert.equal(calendar(data, today).total, 0)
  assert.equal(getSavingsProgress(data, today).days.at(-1).savings, 2500)

  // No se expone un borrado individual. Aquí se comprueba el estado resultante.
  const withoutToday = { ...data, records: data.records.filter(row => row.date !== today) }
  assert.equal(calendar(withoutToday, today).status, 'missing')
  assert.equal(getDailyProgress(withoutToday, today).days.at(-1).total, null)
  assert.equal(getSavingsProgress(withoutToday, today).total.savings, 1250)
  assert.equal(summary(withoutToday).streak.through, '2026-02-06')
  assert.equal(summary(withoutToday).abstinenceDays, 0)
  assert.equal(calendar({ ...data, metadata: {} }, today).status, 'missing')
  assert.equal(makeRecord(today, 1, true, { ...original, referenceId: null }).referenceId, null)
})

test('medianoche local conserva la fecha seleccionada y valida un nuevo día sin usar UTC como fecha civil', () => {
  for (const TZ of ['America/Santiago', 'UTC', 'Pacific/Auckland']) {
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
      import assert from 'node:assert/strict'
      import { millisecondsUntilNextLocalDay, serializeDateOnly } from './src/utils/dateOnly.js'
      import { prepareDailyRecord } from './src/state/tracking.js'
      const before = new Date(2026, 10, 5, 23, 59, 59, 900)
      const after = new Date(before.getTime() + millisecondsUntilNextLocalDay(before))
      assert.equal(millisecondsUntilNextLocalDay(before), 100)
      assert.equal(serializeDateOnly(before), '2026-11-05')
      assert.equal(serializeDateOnly(after), '2026-11-06')
      const metadata = { trackingStartedOn: '2026-11-01' }
      const save = (date, now) => prepareDailyRecord({ date, total: 0 }, null, [], metadata, true, now)
      assert.throws(() => save('2026-11-06', before))
      assert.equal(save('2026-11-05', after).date, '2026-11-05')
      assert.equal(save('2026-11-06', after).date, '2026-11-06')
    `], { cwd: new URL('..', import.meta.url), env: { ...process.env, TZ }, encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
  }
})

test('un respaldo cifrado conserva historial, episodios y estadísticas al cambiar la modalidad', async () => {
  const backup = backupFixture()
  const stores = backup.stores
  const row = { ...stores.dailyRecords[0], total: 10001 }
  stores.dailyRecords = [row]
  stores.episodes = [{ ...row, id: 'ficticio', mode: 'episode', total: 1, emotionId: 'happy', emotionScope: 'episode' }]
  const dataOf = source => ({
    records: source.dailyRecords, episodes: source.episodes,
    periods: source.referencePeriods, metadata: source.metadata[0].value,
  })
  const before = dataOf(stores)
  const previous = structuredClone(before)
  stores.preferences[0].value.interfaceMode = 'easy'
  const password = 'Árboles-violetas-bailan-159'
  const restored = await decryptBackup(await encryptBackup(backup, password), password)
  assert.equal(restored.stores.preferences[0].value.interfaceMode, 'easy')
  assert.deepEqual(dataOf(restored.stores), previous)
  assert.deepEqual(summary(dataOf(restored.stores)), summary(previous))
  assert.equal(calendar(dataOf(restored.stores), row.date).total, 10001)
  assert.equal(calendar(dataOf(restored.stores), row.date).emotions.at(-1).emotionId, 'happy')
  stores.dailyRecords[0].total = Number.MAX_SAFE_INTEGER + 1
  assert.throws(() => validateBackupPayload(backup))
})
