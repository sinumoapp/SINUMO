import { normalizePreferences } from '../state/preferences.js'

// Adaptador para futuros <audio>/<video>. No crea reproductores ni inicia sonidos.
export function createAudioPreferences() {
  const players = new Set()
  let settings = normalizePreferences()
  const apply = player => {
    player.volume = settings.volume / 100
    player.muted = !settings.soundEnabled
    if (!settings.soundEnabled) player.pause()
  }
  return {
    configure(value) { settings = normalizePreferences(value); players.forEach(apply) },
    register(player) { players.add(player); apply(player); return () => players.delete(player) },
    async play(player) {
      apply(player)
      if (!settings.soundEnabled || settings.volume === 0) return false
      try { await player.play(); return true } catch { return false }
    },
  }
}

export const appAudio = createAudioPreferences()
