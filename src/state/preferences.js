export const defaultPreferences = { theme: 'system', darkStart: '21:00', darkEnd: '07:00', soundEnabled: false, volume: 70, voiceId: null, autoTutorials: true, interfaceMode: 'normal' }
export const voices = [
  { id: 'female', label: 'Voz femenina', available: false, sampleSrc: null },
  { id: 'male', label: 'Voz masculina', available: false, sampleSrc: null },
  { id: 'felipe', label: 'Felipe', available: false, sampleSrc: null },
  { id: 'benjamin', label: 'Benjamín', available: false, sampleSrc: null },
]
export const themeModes = ['light', 'dark', 'system', 'schedule']
export const validTime = value => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)

export function normalizePreferences(value = {}) {
  return {
    interfaceMode: value?.interfaceMode === 'easy' ? 'easy' : 'normal',
    autoTutorials: typeof value?.autoTutorials === 'boolean' ? value.autoTutorials : true,
    theme: themeModes.includes(value?.theme) ? value.theme : defaultPreferences.theme,
    darkStart: validTime(value?.darkStart) ? value.darkStart : defaultPreferences.darkStart,
    darkEnd: validTime(value?.darkEnd) ? value.darkEnd : defaultPreferences.darkEnd,
    soundEnabled: typeof value?.soundEnabled === 'boolean' ? value.soundEnabled : defaultPreferences.soundEnabled,
    volume: Number.isInteger(value?.volume) && value.volume >= 0 && value.volume <= 100 ? value.volume : defaultPreferences.volume,
    voiceId: voices.some(voice => voice.id === value?.voiceId) ? value.voiceId : null,
  }
}

export function preferenceErrors(value) {
  if (value.interfaceMode !== undefined && !['normal','easy'].includes(value.interfaceMode)) return 'Selecciona un modo de SINUMO válido.'
  if (value.autoTutorials !== undefined && typeof value.autoTutorials !== 'boolean') return 'Revisa la preferencia de tutoriales.'
  if (!themeModes.includes(value.theme)) return 'Selecciona una opción de apariencia.'
  if (!validTime(value.darkStart) || !validTime(value.darkEnd)) return 'Introduce horas válidas de inicio y término.'
  if (value.darkStart === value.darkEnd) return 'El inicio y el término deben ser diferentes.'
  if (value.soundEnabled !== undefined && typeof value.soundEnabled !== 'boolean') return 'Revisa la preferencia de sonido.'
  if (value.volume !== undefined && (!Number.isInteger(value.volume) || value.volume < 0 || value.volume > 100)) return 'El volumen debe estar entre 0 y 100%.'
  if (value.voiceId != null && !voices.some(voice => voice.id === value.voiceId)) return 'La voz seleccionada no existe.'
  return ''
}

// Construye límites de calendario locales: no suma intervalos fijos de 24 horas.
export function nextThemeBoundary(preferences, now = new Date()) {
  const settings = normalizePreferences(preferences)
  if (settings.theme !== 'schedule' || settings.darkStart === settings.darkEnd) return null
  const candidates = [settings.darkStart, settings.darkEnd].flatMap(time => [0, 1].map(day =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, Number(time.slice(0, 2)), Number(time.slice(3)), 0, 0)))
  return candidates.filter(date => date > now).sort((a, b) => a - b)[0] ?? null
}

// Hora local del dispositivo. El intervalo incluye el inicio y excluye el término.
export function resolveTheme(preferences, systemDark, date = new Date()) {
  const settings = normalizePreferences(preferences)
  if (settings.theme === 'system') return systemDark ? 'dark' : 'light'
  if (settings.theme !== 'schedule') return settings.theme
  const minute = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  const start = minute(settings.darkStart), end = minute(settings.darkEnd)
  const now = date.getHours() * 60 + date.getMinutes()
  if (start === end) return systemDark ? 'dark' : 'light'
  const dark = start < end ? now >= start && now < end : now >= start || now < end
  return dark ? 'dark' : 'light'
}
