import { useLayoutEffect } from 'react'
import { nextThemeBoundary, resolveTheme } from '../state/preferences'
import { cacheTheme } from '../services/themeCache'

export default function useTheme(preferences) {
  useLayoutEffect(() => {
    if (!preferences) return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    let timer = null
    const update = () => {
      if (timer !== null) window.clearTimeout(timer)
      const next = resolveTheme(preferences, media.matches)
      if (document.documentElement.dataset.theme !== next) document.documentElement.dataset.theme = next
      document.documentElement.style.colorScheme = next
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'dark' ? '#171122' : '#F8F6FD')
      const boundary = nextThemeBoundary(preferences)
      timer = boundary ? window.setTimeout(update, Math.max(1, boundary.getTime() - Date.now())) : null
    }
    cacheTheme(preferences)
    update()
    media.addEventListener('change', update)
    window.addEventListener('focus', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      media.removeEventListener('change', update)
      window.removeEventListener('focus', update)
      document.removeEventListener('visibilitychange', update)
      if (timer !== null) window.clearTimeout(timer)
    }
  }, [preferences])
}
