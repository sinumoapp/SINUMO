import source from '../data/activities.json'
import { parseDateOnly } from '../utils/dateOnly.js'

const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/

export function normalizeActivities(items) {
  const seen = new Set()
  return (Array.isArray(items) ? items : []).filter(item => {
    if (!item || typeof item.id !== 'string' || !item.id.trim() || seen.has(item.id) || !parseDateOnly(item.date) || typeof item.title !== 'string' || !item.title.trim()) return false
    if ((item.startTime && !timePattern.test(item.startTime)) || (item.endTime && (!item.startTime || !timePattern.test(item.endTime) || item.endTime < item.startTime))) return false
    seen.add(item.id)
    return true
  }).map(item => ({ id: item.id, title: item.title, date: item.date, startTime: item.startTime || '', endTime: item.endTime || '', location: typeof item.location === 'string' ? item.location : '', description: typeof item.description === 'string' ? item.description : '', type: typeof item.type === 'string' ? item.type : '' }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime) || a.id.localeCompare(b.id))
}

// Sustituir esta capa por un servicio administrado sin cambiar el calendario.
export function getActivities() { return normalizeActivities(source.activities) }
