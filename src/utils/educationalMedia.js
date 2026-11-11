export function educationalMediaUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  const trimmed = value.trim()
  if (!/^(https?:\/\/|\/[^/])/.test(trimmed)) return null
  try { const url = new URL(trimmed, 'https://sinumo.invalid'); return ['https:', 'http:'].includes(url.protocol) ? trimmed : null } catch { return null }
}
