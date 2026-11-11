import test from 'node:test'
import assert from 'node:assert/strict'
import { limitNickname, nicknameCharacters, normalizeProfile, welcomeTitle, journeyGreeting, spaceGreeting } from '../src/utils/profile.js'
import { createOnboardingState, onboardingReducer } from '../src/state/onboarding.js'
import { createOnboardingPersistence, createOnboardingSnapshot } from '../src/services/onboardingPersistence.js'

const reduce = (state, field, value) => onboardingReducer(state, { type: 'profile', field, value })
const atProfile = () => ({ ...createOnboardingState(), page: 'personalization' })

test('perfil opcional sin valores asumidos permite continuar con saludo genérico', () => {
  let state = atProfile()
  assert.deepEqual(state.profile, { avatarId: null, nickname: '', gender: null, trustedContact: null })
  state = onboardingReducer(state, { type: 'continuePersonalization' })
  assert.equal(state.page, 'welcome')
  assert.equal(state.onboarding.completed, false)
  assert.equal(welcomeTitle(state.profile.gender), '¡Qué bueno tenerte en SINUMO!')
  assert.equal(journeyGreeting(state.profile.nickname), '¡Empecemos tu recorrido!')
})

test('saludos completos para las tres preferencias, sin concatenar terminaciones', () => {
  assert.equal(welcomeTitle('hombre'), '¡Bienvenido a SINUMO!')
  assert.equal(welcomeTitle('mujer'), '¡Bienvenida a SINUMO!')
  assert.equal(welcomeTitle('otro'), '¡Qué bueno tenerte en SINUMO!')
  assert.equal(welcomeTitle(undefined), '¡Qué bueno tenerte en SINUMO!')
  assert.equal(journeyGreeting('Beñja 😊'), 'Beñja 😊, ¡empecemos tu recorrido!')
  assert.equal(spaceGreeting({ nickname: 'Ana', gender: 'mujer' }), '¡Bienvenida, Ana!')
  assert.equal(spaceGreeting({ nickname: 'Benja', gender: 'hombre' }), '¡Bienvenido, Benja!')
  assert.equal(spaceGreeting({ nickname: 'Alex', gender: 'otro' }), '¡Hola, Alex!')
})

test('apodos libres limitan 30 caracteres visibles, preservan emojis y espacios interiores', () => {
  assert.equal(nicknameCharacters('👨‍👩‍👧‍👦').length, 1)
  assert.equal(nicknameCharacters('a\u0301').length, 1)
  assert.equal(limitNickname('😊'.repeat(31)), '😊'.repeat(30))
  assert.equal(limitNickname('👨‍👩‍👧‍👦'.repeat(31)), '👨‍👩‍👧‍👦'.repeat(30))
  assert.equal(normalizeProfile({ nickname: '  Beñja  😊  ' }).nickname, 'Beñja  😊')
  assert.equal(normalizeProfile({ nickname: 'mI ApOdO' }).nickname, 'mI ApOdO')
  assert.equal(normalizeProfile({ nickname: {} }).nickname, '')
})

test('solo identificadores de avatar conocidos y claves de género válidas se guardan', () => {
  let state = atProfile()
  state = reduce(state, 'avatarId', 'avatar_03')
  assert.equal(state.profile.avatarId, 'avatar_03')
  assert.equal(reduce(state, 'avatarId', 'https://externo/avatar.png'), state)
  state = reduce(state, 'gender', 'mujer')
  assert.equal(state.profile.gender, 'mujer')
  assert.equal(reduce(state, 'gender', 'unknown').profile.gender, null)
  assert.equal(reduce(state, 'notifications', true), state)
  assert.deepEqual(Object.keys(state.profile).sort(), ['avatarId', 'gender', 'nickname', 'trustedContact'])
})

test('ir atrás mantiene perfil, respuestas clínicas y consumo, sin marcar finalización', () => {
  let state = atProfile()
  const answers = state.answers, consumption = state.consumption, results = state.results
  state = reduce(state, 'nickname', '  Alex  😊  ')
  state = reduce(state, 'gender', 'otro')
  state = reduce(state, 'avatarId', 'avatar_02')
  state = onboardingReducer(state, { type: 'continuePersonalization' })
  assert.equal(state.profile.nickname, 'Alex  😊')
  state = onboardingReducer(state, { type: 'navigate', page: 'personalization' })
  state = onboardingReducer(state, { type: 'navigate', page: 'consumption' })
  state = onboardingReducer(state, { type: 'navigate', page: 'personalization' })
  assert.deepEqual(state.profile, { avatarId: 'avatar_02', nickname: 'Alex  😊', gender: 'otro', trustedContact: null })
  assert.equal(state.answers, answers)
  assert.equal(state.consumption, consumption)
  assert.equal(state.results, results)
  assert.deepEqual(state.onboarding, { completed: false, completedAt: null })
})

test('el paso opcional despu\u00e9s de bienvenida finaliza una vez, sin reinicio', () => {
  const completedAt = '2026-11-05T15:00:00.000Z'
  let state = atProfile()
  assert.equal(onboardingReducer(state, { type: 'completeOnboarding', completedAt }), state)
  state = onboardingReducer(state, { type: 'continuePersonalization' })
  assert.equal(state.onboarding.completed, false)
  assert.equal(onboardingReducer(state, { type: 'completeOnboarding', completedAt: 'invalid' }), state)
  assert.equal(onboardingReducer(state, { type: 'completeOnboarding', completedAt }), state)
  state = onboardingReducer(state, { type: 'continueWelcome' })
  assert.equal(state.page, 'trusted-contact')
  state = onboardingReducer(state, { type: 'completeOnboarding', completedAt })
  assert.equal(state.page, 'dashboard')
  assert.deepEqual(state.onboarding, { completed: true, completedAt })
  assert.equal(onboardingReducer(state, { type: 'completeOnboarding', completedAt: '2027-01-01T00:00:00Z' }), state)
  assert.equal(onboardingReducer(state, { type: 'navigate', page: 'process' }).page, 'dashboard')
})

test('interfaz de persistencia desactivada no simula guardado ni crea almacenamiento', async () => {
  const persistence = createOnboardingPersistence()
  assert.equal(persistence.enabled, false)
  assert.equal(await persistence.load(), null)
  assert.equal(await persistence.save(createOnboardingSnapshot(createOnboardingState())), false)
  assert.throws(() => createOnboardingPersistence({}), TypeError)
})

test('snapshot separa clínica, consumo, perfil y progreso, sin referencias mutables compartidas', async () => {
  const state = reduce(atProfile(), 'nickname', 'Alex')
  const snapshot = createOnboardingSnapshot(state)
  assert.equal(snapshot.profile.nickname, 'Alex')
  assert.equal(snapshot.clinical.answers.fagerstrom !== undefined, true)
  assert.equal(snapshot.consumption.values.packSize, '20')
  assert.equal(snapshot.onboarding.completed, false)
  snapshot.profile.nickname = 'Cambio'
  assert.equal(state.profile.nickname, 'Alex')
  let saved
  const adapter = createOnboardingPersistence({ async load() { return saved ?? null }, async save(value) { saved = value } })
  assert.equal(await adapter.save(snapshot), true)
  assert.equal(await adapter.load(), snapshot)
})
