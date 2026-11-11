// No item is purchasable until a usable, approved asset and price are supplied.
export const numoCosmetics = [
  { id: 'numo-hat-01', name: 'Gorritos', category: 'hat', price: null, assetUrl: null, assetReady: false, available: false },
  { id: 'numo-accessory-01', name: 'Accesorios', category: 'accessory', price: null, assetUrl: null, assetReady: false, available: false },
  { id: 'numo-costume-01', name: 'Disfraces completos', category: 'costume', price: null, assetUrl: null, assetReady: false, available: false },
  { id: 'numo-special-01', name: 'Ediciones especiales', category: 'special', price: null, assetUrl: null, assetReady: false, available: false },
]
export const cosmeticConflicts = { hat: ['hat', 'costume', 'special'], accessory: ['accessory', 'special'], costume: ['costume', 'hat', 'special'], special: ['hat', 'accessory', 'costume', 'special'] }
export function usableCosmetic(item) {
  return Boolean(item?.available && item.assetReady && typeof item.assetUrl === 'string' && /^(\/[^/]|https:\/\/)/.test(item.assetUrl) && Number.isSafeInteger(item.price) && item.price > 0 && cosmeticConflicts[item.category])
}
