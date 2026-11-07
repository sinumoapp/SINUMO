const KEY = 'sinumo.theme-cache.v1'

export function cacheTheme({ theme, darkStart, darkEnd }) {
  // Lista cerrada: nunca copiar perfil, preferencias de audio ni datos de salud.
  try { localStorage.setItem(KEY, JSON.stringify({ version: 1, theme, darkStart, darkEnd })) } catch { /* IndexedDB no depende de esta optimización. */ }
}

export function clearThemeCache() {
  try { localStorage.removeItem(KEY) } catch { /* Caché opcional. */ }
}
