import { dailyConsumption, isConfirmedRecord } from './tracking.js'
import { parseDateOnly, serializeDateOnly } from '../utils/dateOnly.js'
import { dailyRecordsByDate } from './progress.js'
import { getEmotion } from '../data/emotions.js'

// Read-only. A daily total already includes consumption episodes: never add
// episodes to it. Only complete confirmed evidence can reach the public view.
export function emotionCalendarDay(records, date, episodes = [], { start = null, today = date } = {}) {
  if (!parseDateOnly(date)) return null
  const candidate = (records instanceof Map ? records : dailyRecordsByDate(records)).get(date)
  const record = isConfirmedRecord(candidate, start, today) ? candidate : null
  const events = episodes.filter(item => item.date === date && isConfirmedRecord(item, start, today))
  const observations = [
    ...(record?.emotionId ? [{ emotionId: record.emotionId, scope: 'daily_general' }] : []),
    ...(Array.isArray(record?.emotionObservations) ? record.emotionObservations.filter(item => item && (!item.date || item.date === date)).map(item => ({ ...item, scope: item.scope ?? 'daily_general' })) : []),
    ...events.filter(item => item.emotionId).map(item => ({ emotionId: item.emotionId, scope: 'episode', episodeId: item.id, time: item.time ?? null })),
  ].filter(item => getEmotion(item.emotionId))
  return {
    date, hasDailyRecord: Boolean(record), hasEpisodes: events.length > 0,
    total: record ? dailyConsumption(record) : null,
    status: record ? 'confirmed' : candidate && date >= start && date <= today ? 'pending' : 'missing',
    confirmedZero: Boolean(record && dailyConsumption(record) === 0),
    record, episodes: events,
    emotions: [...new Map(observations.map(item => [`${item.emotionId}:${item.scope}:${item.episodeId ?? ''}:${item.time ?? ''}`, item])).values()],
  }
}

export function emotionCalendarMonth(data, month, today) {
  const first = parseDateOnly(month)
  if (!first) return []
  first.setDate(1)
  const last = new Date(first); last.setMonth(last.getMonth() + 1, 0)
  const records = dailyRecordsByDate(data.records)
  return Array.from({ length: last.getDate() }, (_, index) => {
    const date = new Date(first); date.setDate(index + 1)
    return emotionCalendarDay(records, serializeDateOnly(date), data.episodes ?? [], { start: data.metadata?.trackingStartedOn, today })
  })
}
