import { emotions, getEmotion } from '../../data/emotions.js'
import { prepareDailyRecord } from '../../state/tracking.js'
import { parseDateOnly, serializeDateOnly } from '../../utils/dateOnly.js'

// This module is imported exclusively by the DEV-only tools. It never imports
// persistence, store mutations, achievements, notifications, or real user data.
const reference = start => ({ id: 'dev-historical-reference', validFrom: start, daily: 10, price: 5000, packSize: 20 })

export function createHistoricalRecord(values, now = new Date()) {
  const ids = [...new Set(values.emotionIds ?? [])]
  if (ids.some(id => !getEmotion(id))) throw new Error('Selecciona emociones disponibles.')
  const record = prepareDailyRecord({ ...values, emotionId: ids[0] ?? null }, null, [reference(values.date)], { trackingStartedOn: values.date }, true, now)
  return { ...record, developmentOnly: true, emotionObservations: ids.slice(1).map(emotionId => ({ emotionId, scope: 'daily_general' })) }
}

export function generateHistoricalRecords(days, now = new Date()) {
  if (![7, 30].includes(days)) throw new Error('Elige 7 o 30 días.')
  const today = parseDateOnly(serializeDateOnly(now))
  const records = []
  for (let index = 0; index < days; index++) {
    if (index % 6 === 1) continue // A genuine gap in the simulated dataset.
    const date = new Date(today); date.setDate(date.getDate() - (days - 1 - index))
    const emotionIds = index % 5 === 0 ? [] : index % 4 === 0 ? ['calm', 'happy', 'bored'] : [emotions[index % emotions.length].id]
    records.push(createHistoricalRecord({ date: serializeDateOnly(date), total: [0, 3, 7, 1, 5, 2, 9][index % 7], emotionIds, time: index % 3 === 0 ? '15:30' : '' }, now))
  }
  return records
}

export function historicalDataset(records, today) {
  const start = records.reduce((first, record) => record.date < first ? record.date : first, today)
  return { records, episodes: [], periods: [reference(start)], metadata: { trackingStartedOn: start } }
}
