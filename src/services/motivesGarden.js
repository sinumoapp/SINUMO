import { GARDEN_KEY, normalizeGarden, changeGarden } from '../state/motivesGarden'
export function readGarden() {
  try { return normalizeGarden(JSON.parse(localStorage.getItem(GARDEN_KEY))) }
  catch (error) {
    if (error.name === 'SyntaxError' || error.name === 'SecurityError') throw new Error('No pudimos abrir el almacenamiento del jard\u00edn. Tus datos no se han cambiado.', { cause: error })
    throw error
  }
}
export function saveGarden(action) {
  // Read the latest snapshot before each mutation; never overwrite unreadable data.
  const current = readGarden()
  const next = changeGarden(current, action)
  if (next !== current) {
    try { localStorage.setItem(GARDEN_KEY, JSON.stringify(normalizeGarden(next))) }
    catch { throw new Error('No pudimos guardar el motivo en este dispositivo. Revisa el almacenamiento e inténtalo otra vez.') }
  }
  return next
}
