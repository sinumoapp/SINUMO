import { onboardingReducer } from './onboarding.js'

export const previewPages = [
  ['process', 'Evaluaciones iniciales'],
  ['fagerstrom', 'Fagerström'],
  ['richmond', 'Richmond'],
  ['readiness', 'Disposición al cambio'],
  ['consumption', 'Tu consumo'],
  ['personalization', 'Personalización'],
  ['welcome', 'Bienvenida'],
  ['trusted-contact', 'Contacto de confianza'],
]

export function createDevelopmentPreview(saved, page = 'process') {
  if (!previewPages.some(([id]) => id === page)) throw new Error('Pantalla de previsualización no disponible.')
  // Es una copia de trabajo sin adaptador de persistencia, nunca el estado real.
  return { ...structuredClone(saved), page, readinessView: 'situation', onboarding: { completed: false, completedAt: null } }
}

export function developmentPreviewReducer(state, action) {
  return action.type === 'loadPreview' ? action.value : onboardingReducer(state, action)
}
