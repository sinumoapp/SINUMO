import { dailyConsumption, isConfirmedRecord, integerAmount, cigarettesAvoided, estimatedSavings, trackingSummary } from './tracking.js'
import { parseDateOnly, serializeDateOnly } from '../utils/dateOnly.js'

// Read-only selector over the store's IndexedDB snapshot. Daily records are
// replacement totals, never episodes to add together. Keep the latest version
// if an imported snapshot contains duplicate dates (last occurrence on ties).
export function dailyRecordsByDate(records = []) {
  const byDate = new Map()
  const timestamp = record => Date.parse(record.updatedAt ?? record.confirmedAt) || 0
  for (const record of records) {
    if (!parseDateOnly(record?.date)) continue
    const previous = byDate.get(record.date)
    if (!previous || timestamp(record) >= timestamp(previous)) byDate.set(record.date, record)
  }
  return byDate
}

export function getDailyProgress({ records = [], periods = [], metadata } = {}, today, days = 7) {
  const end = parseDateOnly(today)
  if (!end) return { days: [], initialConsumption: null, hasConfirmedRecords: false }
  const count = days === 30 ? 30 : 7
  const byDate = dailyRecordsByDate(records)
  const start = metadata?.trackingStartedOn
  const normalized = Array.from({ length: count }, (_, index) => {
    const date = new Date(end)
    date.setDate(date.getDate() - (count - 1 - index))
    const key = serializeDateOnly(date)
    const record = byDate.get(key)
    const eligible = record && parseDateOnly(start) && key >= start
    const confirmed = isConfirmedRecord(record, start, today)
    return {
      date: key,
      total: confirmed ? dailyConsumption(record) : null,
      status: confirmed ? 'confirmed' : eligible ? 'pending' : 'missing',
    }
  })
  const initial = [...periods].filter(period => parseDateOnly(period.validFrom) && period.validFrom <= today)
    .sort((a, b) => a.validFrom.localeCompare(b.validFrom))[0]
  return {
    days: normalized,
    initialConsumption: initial ? integerAmount(initial.daily) : null,
    hasConfirmedRecords: [...byDate.values()].some(record => isConfirmedRecord(record, start, today)),
  }
}

// Same confirmed-day/reference formulas as Home. Missing dates remain null.
export function getSavingsProgress(data, today, days = 7) {
  const { records = [], periods = [], metadata } = data
  const daily = getDailyProgress(data, today, days).days
  const references = new Map(periods.map(period => [period.id, period]))
  const confirmed = [...dailyRecordsByDate(records).values()]
    .filter(record => isConfirmedRecord(record, metadata?.trackingStartedOn, today))
    .sort((a, b) => a.date.localeCompare(b.date))
  const points = new Map()
  let accumulated = 0, unknownPrice = false
  for (const record of confirmed) {
    const reference = references.get(record.referenceId)
    const avoided = cigarettesAvoided(reference?.daily, dailyConsumption(record))
    if (avoided === null) continue
    const savings = estimatedSavings(avoided, reference?.price, reference?.packSize)
    if (savings === null) unknownPrice = true
    else accumulated += savings
    points.set(record.date, { savings, accumulated: unknownPrice ? null : accumulated })
  }
  return {
    days: daily.map(day => ({ ...day, savings: points.get(day.date)?.savings ?? null, accumulated: points.get(day.date)?.accumulated ?? null })),
    total: trackingSummary(records, periods, metadata?.trackingStartedOn, today),
    period: trackingSummary(records.filter(record => record.date >= daily[0]?.date), periods, metadata?.trackingStartedOn, today),
  }
}
