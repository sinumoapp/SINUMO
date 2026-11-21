// Una fecha de calendario no es un instante UTC. Se crea al mediodía local
// para evitar desplazamientos de día y cambios de hora cercanos a medianoche.
export function parseDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  const [year, month, day] = value.split('-').map(Number)
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return undefined
  const date = new Date(2000, 0, 1, 12)
  date.setFullYear(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : undefined
}

export function serializeDateOnly(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return ''
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function millisecondsUntilNextLocalDay(now) {
  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 0)
  return midnight - now
}

export function isAllowedDateOnly(value, max = serializeDateOnly(new Date())) {
  return Boolean(parseDateOnly(value) && parseDateOnly(max) && value <= max)
}

export function formatDateOnly(value) {
  const date = parseDateOnly(value)
  return date ? new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }).format(date) : ''
}
