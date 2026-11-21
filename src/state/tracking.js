import { parseDateOnly, serializeDateOnly } from '../utils/dateOnly.js'
import { getEmotion } from '../data/emotions.js'

export const triggers = [
  ['stress', 'Estrés'], ['anxiety', 'Ansiedad o nerviosismo'], ['boredom', 'Aburrimiento'],
  ['meal', 'Después de comer'], ['drink', 'Café u otra bebida'], ['social', 'Situación social'],
  ['routine', 'Hábito o rutina'], ['other', 'Otro'], ['unknown', 'No lo sé'],
]

export function integerAmount(value, minimum = 0) {
  if (!['string', 'number'].includes(typeof value) || !/^\d+$/.test(String(value))) return null
  const number = Number(value)
  return Number.isSafeInteger(number) && number >= minimum ? number : null
}

export function unitPrice(price, packSize) {
  return Number.isFinite(price) && price > 0 && Number.isSafeInteger(packSize) && packSize > 0 ? price / packSize : null
}

export function dailyConsumption(record) {
  return record ? integerAmount(record.total) : null
}

// One replacement total per date. On equal timestamps the last version wins.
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

export function cigarettesAvoided(reference, total) {
  if (!Number.isSafeInteger(reference) || reference <= 0 || !Number.isSafeInteger(total) || total < 0) return null
  return Math.max(0, reference - total)
}

export function estimatedSavings(avoided, price, packSize) {
  const cost = unitPrice(price, packSize)
  return Number.isFinite(avoided) && avoided >= 0 && cost !== null ? avoided * cost : null
}

export function previousLocalDay(value) {
  const date = parseDateOnly(value)
  if (!date) return null
  date.setDate(date.getDate() - 1)
  return serializeDateOnly(date)
}

export function isTrackingDate(date, start, today) {
  return Boolean(parseDateOnly(date) && parseDateOnly(start) && parseDateOnly(today) && date >= start && date <= today)
}

export function isConfirmedRecord(record, start, today) {
  return Boolean(record && isTrackingDate(record.date, start, today) &&
    record.status === 'confirmed' && record.closed === true && record.confirmedAt && !Number.isNaN(Date.parse(record.confirmedAt)) && dailyConsumption(record) !== null)
}

export function dailyRecordStatus(record, start, today) {
  if (!isTrackingDate(record?.date, start, today)) return 'missing'
  return isConfirmedRecord(record, start, today) ? 'confirmed' : 'pending'
}

export function confirmedAbstinenceDays(records, start, today) {
  return [...dailyRecordsByDate(records).values()].filter(record => isConfirmedRecord(record, start, today) && dailyConsumption(record) === 0).length
}

export function reductionStreak(records, periods, start, today) {
  const map = dailyRecordsByDate(records)
  const references = new Map(periods.map(period => [period.id, period]))
  let date = isConfirmedRecord(map.get(today), start, today) ? today : previousLocalDay(today)
  const through = date
  let count = 0, allZero = true
  while (date && date >= start) {
    const record = map.get(date)
    const reference = references.get(record?.referenceId)
    if (!isConfirmedRecord(record, start, today) || cigarettesAvoided(reference?.daily, dailyConsumption(record)) === null || dailyConsumption(record) >= reference.daily) break
    count++
    allZero = allZero && dailyConsumption(record) === 0
    date = previousLocalDay(date)
  }
  return { count, allZero: count > 0 && allZero, through: count ? through : null }
}

export function trackingSummary(records, periods, start, today) {
  const references = new Map(periods.map(period => [period.id, period]))
  const confirmed = [...dailyRecordsByDate(records).values()].filter(record => isConfirmedRecord(record, start, today))
  const eligible = confirmed.map(record => {
    const reference = references.get(record.referenceId)
    const avoided = cigarettesAvoided(reference?.daily, dailyConsumption(record))
    return { avoided, savings: estimatedSavings(avoided, reference?.price, reference?.packSize) }
  }).filter(day => day.avoided !== null)
  return {
    confirmedDays: confirmed.length,
    eligibleDays: eligible.length,
    excludedDays: confirmed.length - eligible.length,
    avoided: eligible.length ? eligible.reduce((sum, day) => sum + day.avoided, 0) : null,
    savings: eligible.length && eligible.every(day => day.savings !== null) ? eligible.reduce((sum, day) => sum + day.savings, 0) : null,
    abstinenceDays: confirmedAbstinenceDays(records, start, today),
    streak: reductionStreak(records, periods, start, today),
  }
}

export function createReferencePeriod(values, start) {
  return { id: `initial_${start}`, validFrom: start, daily: integerAmount(values.daily), price: integerAmount(values.price, 1), packSize: integerAmount(values.packSize, 1) }
}

export function referenceForDate(periods, date) {
  return periods.filter(period => period.validFrom <= date).sort((a, b) => b.validFrom.localeCompare(a.validFrom))[0]
}

export function recordErrors(values, start, today) {
  const errors = {}
  if (!isTrackingDate(values.date, start, today)) errors.date = 'Elige una fecha desde el inicio del seguimiento hasta hoy.'
  if (integerAmount(values.total) === null) errors.total = 'Ingresa una cantidad entera de 0 o más.'
  if (values.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(values.time)) errors.time = 'Ingresa una hora válida.'
  if (values.trigger && !triggers.some(([key]) => key === values.trigger)) errors.trigger = 'Selecciona una opción válida.'
  if (values.emotionId && !getEmotion(values.emotionId)) errors.emotionId = 'Selecciona una emoción disponible o deja el campo vacío.'
  return errors
}

export function prepareDailyRecord(values, existing, periods, metadata, confirmed, now = new Date()) {
  const today = serializeDateOnly(now)
  if (Object.keys(recordErrors(values, metadata?.trackingStartedOn, today)).length) throw new Error('Revisa los campos del registro antes de guardar.')
  const total = integerAmount(values.total)
  return {
    ...existing,
    date: values.date, total, mode: 'daily_total', status: confirmed ? 'confirmed' : 'pending', closed: confirmed,
    confirmedAt: confirmed ? now.toISOString() : null, updatedAt: now.toISOString(),
    referenceId: existing ? existing.referenceId ?? null : referenceForDate(periods, values.date)?.id ?? null,
    time: total > 0 && values.time ? values.time : null,
    trigger: values.trigger === undefined ? existing?.trigger ?? null : total > 0 && values.trigger ? values.trigger : null,
    triggerNote: values.trigger === undefined && values.triggerNote === undefined ? existing?.triggerNote ?? '' : total > 0 && values.trigger === 'other' ? String(values.triggerNote ?? '').trim().slice(0, 200) : '',
    emotionId: values.emotionId === undefined ? existing?.emotionId ?? null : values.emotionId || null,
    emotionScope: 'daily_general',
  }
}
