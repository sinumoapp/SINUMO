import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { createOnboardingState, onboardingReducer } from '../src/state/onboarding.js'

let server, Calendar, activities
before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  Calendar = (await server.ssrLoadModule('/src/components/home/ActivitiesCalendar.jsx')).default
  activities = await server.ssrLoadModule('/src/services/activities.js')
})
after(async () => { await server?.close() })

test('actividades públicas: fechas y horas válidas, orden estable, sin duplicados ni datos personales', () => {
  const events = activities.normalizeActivities([
    { id: 'later', title: 'Actividad de prueba', date: '2027-01-04', startTime: '15:00', participant: 'No copiar' },
    { id: 'first', title: 'Prueba', date: '2027-01-03', startTime: '10:00', endTime: '11:00' },
    { id: 'first', title: 'Duplicado', date: '2027-01-03' },
    { id: 'invalid', title: 'Fecha inválida', date: '2027-02-30' },
    { id: 'time', title: 'Hora inválida', date: '2027-01-03', startTime: '25:00' },
    { id: 'end', title: 'Fin anterior', date: '2027-01-03', startTime: '12:00', endTime: '11:00' },
  ])
  assert.deepEqual(events.map(event => event.id), ['first', 'later'])
  assert.equal('participant' in events[1], false)
  assert.deepEqual(activities.normalizeActivities(null), [])
})

test('el JSON inicial no publica talleres inventados y el calendario ofrece estados vacíos', () => {
  assert.deepEqual(activities.getActivities(), [])
  const html = renderToStaticMarkup(createElement(Calendar, { today: '2026-11-05' }))
  assert.match(html, /CALENDARIO/)
  assert.match(html, /No hay actividades programadas/)
  assert.match(html, /Pronto compartiremos nuevas actividades/)
})

test('calendario marca las fechas y muestra eventos de prueba; los textos son escapados', () => {
  const events = activities.normalizeActivities([{ id: 'test', title: '<script>prueba</script>', date: '2026-11-05', startTime: '10:00', location: 'Lugar de prueba' }])
  const html = renderToStaticMarkup(createElement(Calendar, { today: '2026-11-05', activities: events }))
  assert.match(html, /activities-has-event/)
  assert.match(html, /&lt;script&gt;prueba&lt;\/script&gt;/)
  assert.match(html, /Lugar de prueba/)
})

test('editar personalización después del onboarding mantiene datos clínicos, consumo y finalización', () => {
  const state = { ...createOnboardingState(), page: 'dashboard', onboarding: { completed: true, completedAt: '2026-11-05T10:00:00Z' } }
  const next = onboardingReducer(state, { type: 'profile', field: 'nickname', value: 'Alex 🌿' })
  assert.equal(next.profile.nickname, 'Alex 🌿')
  for (const field of ['answers', 'results', 'consumption', 'onboarding']) assert.equal(next[field], state[field])
  assert.equal(next.page, 'dashboard')
})
