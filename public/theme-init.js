// Caché visual derivada: IndexedDB sigue siendo la única fuente de verdad.
// Script clásico bloqueante en <head>, antes de pintar contenido o cargar React.
;(() => {
  let value = null
  try { value = JSON.parse(localStorage.getItem('sinumo.theme-cache.v1')) } catch { /* Caché opcional. */ }
  const validTime = time => typeof time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)
  let theme = value?.version === 1 && ['light', 'dark', 'system', 'schedule'].includes(value.theme) ? value.theme : 'system'
  const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  if (theme === 'schedule') {
    if (!validTime(value.darkStart) || !validTime(value.darkEnd) || value.darkStart === value.darkEnd) theme = system
    else {
      const now = new Date(), minute = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
      const current = now.getHours() * 60 + now.getMinutes(), start = minute(value.darkStart), end = minute(value.darkEnd)
      theme = (start < end ? current >= start && current < end : current >= start || current < end) ? 'dark' : 'light'
    }
  }
  if (theme === 'system') theme = system
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#171122' : '#F8F6FD')
})()
