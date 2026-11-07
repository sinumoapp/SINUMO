import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizePreferences, preferenceErrors, resolveTheme, nextThemeBoundary, defaultPreferences } from '../src/state/preferences.js'

const settings = { theme: 'schedule', darkStart: '20:00', darkEnd: '07:00' }
const at = (hour, minute = 0) => new Date(2026, 10, 7, hour, minute)

test('preferencias antiguas o ausentes usan valores seguros sin mutar los datos', () => {
  assert.equal(normalizePreferences().theme, 'system')
  assert.equal(normalizePreferences(null).theme, 'system')
  const input = { theme: 'wrong', darkStart: '24:10', darkEnd: null }
  assert.deepEqual(normalizePreferences(input), defaultPreferences)
  assert.equal(input.theme, 'wrong')
})

test('preferencias existentes conservan horarios y añaden audio sin sobrescribirlos', () => {
  const existing = { theme: 'dark', darkStart: '20:00', darkEnd: '06:30' }
  const normalized = normalizePreferences(existing)
  assert.equal(normalized.darkStart, '20:00')
  assert.equal(normalized.darkEnd, '06:30')
  assert.equal(normalized.theme, 'dark')
  assert.equal(normalized.soundEnabled, false)
  assert.equal(normalized.voiceId, null)
  assert.equal(normalizePreferences().darkStart, '21:00')
})

test('próximo límite es estricto y funciona en intervalos nocturnos y diurnos', () => {
  for (const [now, expected] of [[at(19),at(20)], [at(20),new Date(2026,10,8,7)], [at(0),at(7)], [at(7),at(20)]]) {
    assert.equal(nextThemeBoundary(settings,now).getTime(),expected.getTime())
  }
  const daytime = {...settings,darkStart:'08:30',darkEnd:'17:15'}
  assert.equal(nextThemeBoundary(daytime,at(9)).getTime(),at(17,15).getTime())
  assert.equal(nextThemeBoundary({...settings,theme:'system'},at(12)),null)
  assert.equal(nextThemeBoundary({...settings,darkEnd:'20:00'},at(12)),null)
})

test('volumen numérico y voces conservan identificadores estables', () => {
  assert.equal(preferenceErrors({...defaultPreferences,volume:0}), '')
  assert.equal(preferenceErrors({...defaultPreferences,volume:100}), '')
  for (const volume of [-1,101,20.5,'50',NaN]) assert.ok(preferenceErrors({...defaultPreferences,volume}))
  assert.equal(normalizePreferences({...defaultPreferences,soundEnabled:true,volume:32,voiceId:'benjamin'}).voiceId,'benjamin')
  assert.ok(preferenceErrors({...defaultPreferences,voiceId:'invented'}))
})

test('claro, oscuro y automático resuelven independientemente de la hora', () => {
  assert.equal(resolveTheme({ theme: 'light' }, true, at(23)), 'light')
  assert.equal(resolveTheme({ theme: 'dark' }, false, at(12)), 'dark')
  assert.equal(resolveTheme({ theme: 'system' }, true), 'dark')
  assert.equal(resolveTheme({ theme: 'system' }, false), 'light')
})

test('horario nocturno cruza medianoche y respeta los límites locales', () => {
  for (const [hour, minute, expected] of [[19,59,'light'],[20,0,'dark'],[23,59,'dark'],[0,0,'dark'],[6,59,'dark'],[7,0,'light']]) {
    assert.equal(resolveTheme(settings, false, at(hour, minute)), expected)
  }
})

test('horario diurno y minutos exactos también son válidos', () => {
  const day = { theme: 'schedule', darkStart: '08:30', darkEnd: '17:15' }
  assert.equal(resolveTheme(day, false, at(8,29)), 'light')
  assert.equal(resolveTheme(day, false, at(8,30)), 'dark')
  assert.equal(resolveTheme(day, true, at(17,15)), 'light')
})

test('horas inválidas o iguales no se pueden guardar', () => {
  assert.equal(preferenceErrors(settings), '')
  for (const patch of [{theme:'invalid'}, {darkStart:''}, {darkEnd:'24:00'}, {darkEnd:'20:00'}]) assert.ok(preferenceErrors({...settings,...patch}))
  assert.equal(resolveTheme({...settings,darkEnd:'20:00'}, true), 'dark')
})
