import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createOnboardingState } from '../src/state/onboarding.js'
import { createDevelopmentPreview, developmentPreviewReducer, previewPages } from '../src/state/developmentPreview.js'

test('previsualizar todas las pantallas no modifica el estado real ni su finalización', () => {
  const real = { ...createOnboardingState(), page: 'dashboard', profile: { nickname: 'Perfil ficticio', avatarId: null, gender: 'otro' }, onboarding: { completed: true, completedAt: '2026-11-06T10:00:00Z' } }
  const before = structuredClone(real)
  for (const [page] of previewPages) {
    const draft = createDevelopmentPreview(real, page)
    assert.equal(draft.page, page)
    assert.equal(draft.profile.nickname, real.profile.nickname)
    assert.notEqual(draft.profile, real.profile)
    draft.answers.fagerstrom.test = 'solo copia'
    assert.deepEqual(real, before)
  }
  assert.throws(() => createDevelopmentPreview(real, 'no-existe'))
})

test('el recorrido de prueba reutiliza el reducer y puede terminar sin completar el real', () => {
  const real = createOnboardingState()
  let draft = createDevelopmentPreview(real, 'personalization')
  draft = developmentPreviewReducer(draft, { type: 'profile', field: 'nickname', value: 'Solo memoria' })
  draft = developmentPreviewReducer(draft, { type: 'continuePersonalization' })
  assert.equal(draft.page, 'welcome')
  draft = developmentPreviewReducer(draft, { type: 'continueWelcome' })
  draft = developmentPreviewReducer(draft, { type: 'completeOnboarding', completedAt: '2026-11-06T10:00:00Z' })
  assert.equal(draft.page, 'dashboard')
  assert.equal(draft.onboarding.completed, true)
  assert.equal(real.onboarding.completed, false)
  assert.equal(real.profile.nickname, '')
})
