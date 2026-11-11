export const NUMONEDA_REWARDS = {
  onboarding: { amount: 50, label: 'Completar onboarding' },
  'first-consumption-log': { amount: 20, label: 'Primer registro confirmado' },
  'first-motive': { amount: 20, label: 'Primer motivo personal' },
  activity: { amount: 15, label: 'Actividad educativa' },
  module: { amount: 50, label: 'Módulo principal' },
}
export function contentReward(content, mode = 'pending') {
  if (!['real', 'simulated', 'pending'].includes(mode)) throw new Error('Tipo de recompensa no válido.')
  if (mode === 'real' && (!content.reviewed || content.availability !== 'available' || !content.completionPolicy?.reviewed)) mode = 'pending'
  return { ...NUMONEDA_REWARDS[content.kind === 'module' ? 'module' : 'activity'], mode, granted: false, source: content.id }
}
