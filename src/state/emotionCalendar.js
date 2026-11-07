import { dailyConsumption } from './tracking.js'
import { parseDateOnly } from '../utils/dateOnly.js'

// Adaptador de lectura para un futuro calendario; no crea registros ni infiere causas.
export function emotionCalendarDay(records, date, episodes = []) {
  if (!parseDateOnly(date)) return null
  const record = records.find(item => item.date === date)
  const events = episodes.filter(item => item.date === date)
  return {
    date, hasDailyRecord: Boolean(record), hasEpisodes: events.length > 0,
    total: record ? dailyConsumption(record) : null,
    status: record?.status ?? 'missing',
    confirmedZero: Boolean(record?.status === 'confirmed' && record.closed === true && dailyConsumption(record) === 0),
    emotions: [
      ...(record?.emotionId ? [{ emotionId: record.emotionId, scope: 'daily_general' }] : []),
      ...(Array.isArray(record?.emotionObservations) ? record.emotionObservations.map(item => ({ ...item })) : []),
      ...events.filter(item => item.emotionId).map(item => ({ emotionId: item.emotionId, scope: 'episode', episodeId: item.id, time: item.time ?? null })),
    ],
  }
}
