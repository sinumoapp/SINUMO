// Accept formatting only; the dial URI receives digits and one optional leading +.
export function normalizePhone(value) {
  if (typeof value !== 'string' || value.length > 60 || !/^\+?[0-9\s().-]+$/.test(value.trim())) return null
  let phone = value.trim().replace(/[\s().-]/g, '')
  if (phone.startsWith('00')) phone = '+' + phone.slice(2)
  return /^\+?[0-9]{7,15}$/.test(phone) && !/^\+?0+$/.test(phone) && (!phone.startsWith('+') || /^\+[1-9]/.test(phone)) ? phone : null
}
export function normalizeTrustedContact(value) {
  if (!value || typeof value.name !== 'string') return null
  const name = value.name.trim().slice(0, 80), phone = normalizePhone(value.phone)
  return name && phone ? { name, phone } : null
}
export function contactTel(value) {
  const contact = normalizeTrustedContact(value)
  return contact ? `tel:${contact.phone}` : null
}
