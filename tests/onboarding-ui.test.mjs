import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { createOnboardingState, onboardingReducer } from '../src/state/onboarding.js'
import { instruments } from '../src/data/instruments.js'

let server, Onboarding, SkipDialog, App, InstrumentQuestion, ReadinessPage, DiscreteSlider
before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  Onboarding = (await server.ssrLoadModule('/src/pages/Onboarding.jsx')).default
  SkipDialog = (await server.ssrLoadModule('/src/components/onboarding/SkipDialog.jsx')).default
  App = (await server.ssrLoadModule('/src/App.jsx')).default
  InstrumentQuestion = (await server.ssrLoadModule('/src/components/onboarding/InstrumentQuestion.jsx')).default
  ReadinessPage = (await server.ssrLoadModule('/src/pages/onboarding/ReadinessPage.jsx')).default
  DiscreteSlider = (await server.ssrLoadModule('/src/components/onboarding/DiscreteSlider.jsx')).default
})
after(async () => { await server?.close() })

function session() {
  let state = createOnboardingState()
  let menus = 0
  const dispatch = action => { state = onboardingReducer(state, action) }
  const props = () => ({ state, dispatch, storage: { state, dispatch, data: { metadata: null, records: [], periods: [], notifications: [] } }, onMenu: () => { menus++ } })
  return {
    get state() { return state },
    get menus() { return menus },
    dispatch,
    html() { return renderToStaticMarkup(createElement(Onboarding, props())) },
    back() {
      if (state.page === 'process') menus++
      else dispatch({ type: 'navigate', page: state.page === 'welcome' ? 'personalization' : state.page === 'personalization' ? 'consumption' : 'process' })
    },
    skip() { dispatch({ type: 'skip' }) },
  }
}

test('App espera la lectura local antes de decidir entre introducción y Home', () => {
  const html = renderToStaticMarkup(createElement(App))
  assert.ok(html.includes('Cargando tus datos de SINUMO'))
  assert.ok(!html.includes('Comencemos tu proceso'))
})

test('todas las pantallas y los regresos mantienen los datos de la sesión', () => {
  const s = session()
  assert.match(s.html(), /Comencemos tu proceso/)
  assert.match(s.html(), /disabled=""[^>]*>Continuar/)
  for (const id of ['fagerstrom', 'richmond']) {
    s.dispatch({ type: 'navigate', page: id })
    assert.doesNotMatch(s.html(), /Versión oficial pendiente/)
    assert.match(s.html(), /Responde cada pregunta según tu experiencia/)
    assert.match(s.html(), /disabled=""[^>]*>Completar/)
    s.back()
    assert.equal(s.state.page, 'process')
  }
  s.dispatch({ type: 'navigate', page: 'readiness' })
  assert.match(s.html(), /¿Cuál de estas opciones describe mejor/)
  assert.doesNotMatch(s.html(), />Completar<\/button>/)
  s.dispatch({ type: 'answer', id: 'readiness', field: 'situation', value: 'smoking' })
  s.dispatch({ type: 'answer', id: 'readiness', field: 'intention', value: 'none' })
  s.dispatch({ type: 'readinessNavigate', view: 'result' })
  assert.doesNotMatch(s.html(), /disabled=""[^>]*>Completar/)
  s.dispatch({ type: 'completeAssessment', id: 'readiness', evaluatedAt: '2026-11-04T12:00:00.000Z' })
  assert.match(s.html(), /aria-label="Completada"/)
  s.dispatch({ type: 'navigate', page: 'readiness' })
  assert.match(s.html(), /Precontemplación/)
  s.dispatch({ type: 'answer', id: 'readiness', field: 'intention', value: 'thirty_days' })
  s.back()
  assert.doesNotMatch(s.html(), /aria-label="Completada"/)
  s.skip()
  assert.equal(s.state.page, 'consumption')
  assert.match(s.html(), /Tu consumo/)
  assert.match(s.html(), /disabled=""[^>]*>Continuar/)
  s.dispatch({ type: 'consumption', field: 'price', value: '6500' })
  s.back()
  assert.equal(s.state.page, 'process')
  s.skip()
  assert.match(s.html(), /value="6500"/)
  s.skip()
  assert.equal(s.state.page, 'personalization')
  assert.match(s.html(), /PERSONALIZA TU EXPERIENCIA/)
  s.dispatch({ type: 'continuePersonalization' })
  assert.equal(s.state.page, 'welcome')
  assert.match(s.html(), /¡QUÉ BUENO TENERTE EN SINUMO!/)
  assert.equal((s.html().match(/class="is-current"/g) ?? []).length, 3)
  s.back()
  assert.equal(s.state.page, 'personalization')
  s.back()
  assert.equal(s.state.page, 'consumption')
  s.back()
  s.back()
  assert.equal(s.menus, 1)
  assert.equal(s.state.consumption.price, '6500')
})

test('consumo completo habilita Continuar con fecha opcional vacía', () => {
  const s = session()
  s.skip()
  for (const [field, value] of Object.entries({ daily: '0', price: '4500', startYear: String(new Date().getFullYear()), stopped: 'yes' })) {
    s.dispatch({ type: 'consumption', field, value })
  }
  const html = s.html()
  assert.doesNotMatch(html, /disabled=""[^>]*>Continuar/)
  const dateField = html.match(/<button[^>]*id="quit-date"[^>]*>/)?.[0]
  assert.ok(dateField)
  assert.doesNotMatch(dateField, /required/)
  assert.match(html, /type="hidden" name="quit-date" value=""/)
  assert.doesNotMatch(html, /type="date"/)
  s.dispatch({ type: 'completeConsumption' })
  assert.equal(s.state.page, 'personalization')
  s.back()
  assert.equal(s.state.consumption.daily, '0')
  assert.equal(s.state.consumption.quitDate, '')
})

test('las tarjetas muestran el total guardado y retiran resultados al editar', () => {
  const s = session()
  for (const id of ['fagerstrom', 'richmond']) {
    for (const question of instruments[id].questions) {
      const option = question.options.reduce((a, b) => b.score < a.score ? b : a)
      s.dispatch({ type: 'answer', id, field: question.id, value: option.value })
    }
    s.dispatch({ type: 'completeAssessment', id })
  }
  const html = s.html()
  assert.equal((html.match(/Puntaje: 0\/10/g) ?? []).length, 2)
  assert.match(html, /Dependencia muy baja/)
  assert.equal((html.match(/aria-label="Completada"/g) ?? []).length, 2)
  assert.doesNotMatch(html, /están pendientes de incorporar/)
  s.dispatch({ type: 'answer', id: 'fagerstrom', field: 'cigarettes', value: '' })
  assert.doesNotMatch(s.html(), /Dependencia muy baja/)
  assert.equal((s.html().match(/Puntaje: 0\/10/g) ?? []).length, 1)
})

test('el diálogo tiene relaciones accesibles y dos acciones claras', () => {
  const html = renderToStaticMarkup(createElement(SkipDialog, { onDismiss() {}, onConfirm() {} }))
  assert.match(html, /<dialog[^>]*aria-labelledby="skip-title"[^>]*aria-describedby="skip-message"/)
  assert.match(html, />Volver<\/button>/)
  assert.match(html, />Saltar por ahora<\/button>/)
})

function findElements(element, type) {
  if (!element || typeof element !== 'object') return []
  const children = [element.props?.children].flat(Infinity)
  return [...(element.type === type ? [element] : []), ...children.flatMap(child => findElements(child, type))]
}

test('slider sin dropdown conserva pendiente, selecciona puntos y admite teclado', () => {
  const question = instruments.fagerstrom.questions[0]
  let value
  const render = () => DiscreteSlider({ id: 'question-cigarettes', options: question.options, value, onChange: next => { value = next } })
  let tree = render()
  let range = findElements(tree, 'input')[0]
  assert.equal(value, undefined)
  assert.match(range.props['aria-valuetext'], /Sin responder/)
  assert.equal(findElements(tree, 'select').length, 0)
  const marks = findElements(tree, 'span').filter(element => element.props.className?.startsWith('discrete-slider-point'))
  assert.equal(marks.length, 4)
  assert.ok(marks.every(mark => !mark.props.className.includes('is-selected')))
  range.props.onPointerUp({ currentTarget: { value: '0' } })
  assert.equal(value, 'tenOrLess')
  tree = render()
  assert.equal(findElements(tree, 'output')[0].props.children, '10 o menos')
  range = findElements(tree, 'input')[0]
  range.props.onChange({ target: { value: '3' } })
  tree = render()
  assert.equal(findElements(tree, 'output')[0].props.children, '31 a más')
  findElements(tree, 'input')[0].props.onChange({ target: { value: '1' } })
  tree = render()
  assert.equal(findElements(tree, 'input')[0].props.value, 1)
  assert.equal(findElements(tree, 'output')[0].props.children, '11 a 20')
  value = undefined
  tree = render()
  findElements(tree, 'input')[0].props.onKeyDown({ key: 'End', preventDefault() {} })
  assert.equal(value, 'thirtyOneOrMore')
})

test('preguntas se renderizan dentro de tarjetas sin legend ni desplegables', () => {
  for (const id of ['fagerstrom', 'richmond']) {
    const html = session()
    html.dispatch({ type: 'navigate', page: id })
    const markup = html.html()
    assert.equal((markup.match(/class="instrument-question"/g) ?? []).length, instruments[id].questions.length)
    assert.doesNotMatch(markup, /<legend|<select|Elegir una alternativa/)
    assert.match(markup, new RegExp(instruments[id].title.toLocaleUpperCase('es')))
  }
})

test('Sí/No no tiene valor inicial y solo puede seleccionar una respuesta', () => {
  const question = instruments.fagerstrom.questions[2]
  let value
  const render = () => InstrumentQuestion({ question, index: 2, value, onChange: next => { value = next } })
  let inputs = findElements(render(), 'input')
  assert.equal(inputs.filter(input => input.props.checked).length, 0)
  inputs.find(input => input.props.value === 'yes').props.onChange()
  inputs = findElements(render(), 'input')
  assert.equal(inputs.filter(input => input.props.checked).length, 1)
  assert.equal(value, 'yes')
  inputs.find(input => input.props.value === 'no').props.onChange()
  inputs = findElements(render(), 'input')
  assert.equal(inputs.filter(input => input.props.checked).length, 1)
  assert.equal(value, 'no')
})

test('disposición muestra una sola pregunta; las opciones avanzan y Completar guarda la etapa', () => {
  let state = onboardingReducer(createOnboardingState(), { type: 'navigate', page: 'readiness' })
  const dispatch = action => { state = onboardingReducer(state, action) }
  const render = () => ReadinessPage({ answers: state.answers.readiness, view: state.readinessView, consumption: state.consumption, fagerstrom: {}, evaluatedAt: state.readinessEvaluatedAt, dispatch })
  let tree = render()
  assert.equal(findElements(tree, 'button').length, 4)
  assert.ok(findElements(tree, 'button').every(button => !button.props['aria-pressed']))
  findElements(tree, 'button')[0].props.onClick()
  assert.equal(state.readinessView, 'intention')
  tree = render()
  assert.equal(findElements(tree, 'button').length, 3)
  findElements(tree, 'button')[0].props.onClick()
  assert.equal(state.readinessView, 'attempt24h')
  tree = render()
  assert.equal(findElements(tree, 'button').length, 2)
  findElements(tree, 'button')[0].props.onClick()
  tree = render()
  assert.equal(state.readinessView, 'result')
  const html = renderToStaticMarkup(tree)
  assert.match(html, /Preparación/)
  assert.doesNotMatch(html, /Actualmente fumo\./)
  const completeButton = findElements(tree, 'section')[0].props.children.find(child => child?.props?.children === 'Completar')
  completeButton.props.onClick()
  assert.equal(state.page, 'process')
  assert.equal(state.completed.readiness, true)
  assert.equal(state.readinessStage, 'preparation')
  assert.ok(state.readinessEvaluatedAt)
})

test('resultado indeterminado no se completa y un conflicto muestra una advertencia', () => {
  let html = renderToStaticMarkup(createElement(ReadinessPage, { answers: {}, view: 'result', consumption: {}, dispatch() {} }))
  assert.match(html, /Indeterminada/)
  assert.match(html, /disabled=""[^>]*>Completar/)
  html = renderToStaticMarkup(createElement(ReadinessPage, { answers: { situation: 'quit_recent' }, view: 'result', consumption: { stopped: 'no' }, dispatch() {} }))
  assert.match(html, /Revisa tus datos/)
  assert.doesNotMatch(html, /días de abstinencia/)
})

test('personalización sin datos muestra controles opcionales y notificaciones deshabilitadas', () => {
  const s = session()
  s.dispatch({ type: 'navigate', page: 'personalization' })
  const html = s.html()
  assert.match(html, /PERSONALIZA TU EXPERIENCIA/)
  assert.match(html, /type="submit"[^>]*>CONTINUAR/)
  assert.doesNotMatch(html, /checked=""/)
  assert.match(html, /role="switch"[^>]*disabled=""/)
  assert.match(html, /PRÓXIMAMENTE/)
})

test('la bienvenida escapa el apodo como texto y la pantalla final no ofrece reinicio', () => {
  const s = session()
  s.dispatch({ type: 'navigate', page: 'personalization' })
  s.dispatch({ type: 'profile', field: 'nickname', value: '<b>Alex</b>' })
  s.dispatch({ type: 'profile', field: 'gender', value: 'mujer' })
  s.dispatch({ type: 'continuePersonalization' })
  assert.match(s.html(), /¡BIENVENIDA A SINUMO!/)
  assert.match(s.html(), /&lt;b&gt;Alex&lt;\/b&gt;/)
  assert.doesNotMatch(s.html(), /<b>Alex<\/b>/)
  s.dispatch({ type: 'continueWelcome' })
  assert.match(s.html(), /Ahora no/)
  s.dispatch({ type: 'completeOnboarding', completedAt: '2026-11-05T15:00:00Z' })
  assert.match(s.html(), /Cigarrillos evitados/)
  assert.doesNotMatch(s.html(), /onboarding-header|Reiniciar/)
  assert.match(s.html(), /home-bottom-nav/)
})
