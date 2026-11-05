import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, join, sep, basename } from 'node:path'
import { once } from 'node:events'
import { createServer } from 'vite'

const pause = ms => new Promise(done => setTimeout(done, ms))
const output = resolve('tmp/ui-review')
await mkdir(output, { recursive: true })
const profile = await mkdtemp(join(tmpdir(), 'sinumo-ui-'))
const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } })
let chrome, socket
try {
  await server.listen()
  const base = `http://127.0.0.1:${server.httpServer.address().port}`
  console.log('Servidor de pruebas:', base)
  chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', 'about:blank'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] })
  let log = ''
  chrome.stderr.on('data', data => { log += data.toString() })
  for (let attempt = 0; attempt < 100 && !log.includes('DevTools listening on'); attempt++) {
    if (chrome.exitCode !== null) throw new Error(`Chrome terminó: ${log.slice(-1000)}`)
    await pause(100)
  }
  const debuggerUrl = log.match(/DevTools listening on (ws:\/\/[^\s]+)/)?.[1]
  console.log('Chrome iniciado; depurador:', Boolean(debuggerUrl))
  if (!debuggerUrl) throw new Error(`No se pudo iniciar Chrome: ${log.slice(-1000)}`)
  const port = new URL(debuggerUrl).port
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl)
  await Promise.race([once(socket, 'open'), pause(5000).then(() => { throw new Error('Conexión CDP agotada') })])
  console.log('Navegador conectado')
  let sequence = 0
  const pending = new Map()
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data)
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) reject(new Error(JSON.stringify(message.error)))
      else resolve(message.result)
    }
  })
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence
    const timeout = setTimeout(() => { pending.delete(id); reject(new Error(`CDP agotado: ${method}`)) }, 10000)
    pending.set(id, { resolve: value => { clearTimeout(timeout); resolve(value) }, reject: error => { clearTimeout(timeout); reject(error) } })
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails))
    return result.result.value
  }
  const waitFor = async expression => {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (await evaluate(expression)) return
      await pause(50)
    }
    throw new Error(`Espera agotada: ${expression}`)
  }
  await send('Page.enable')
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
  await send('Page.navigate', { url: base })
  console.log('Aplicación abierta')
  await waitFor(`!![...document.querySelectorAll('button')].find(b=>b.textContent==='ENTRAR')`)
  await evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent==='ENTRAR').click()`)
  await waitFor(`!!document.querySelector('.assessment-card')`)
  const review = []
  for (const id of ['fagerstrom', 'richmond']) {
    console.log('Revisando:', id)
    const title = id === 'fagerstrom' ? 'Fagerström' : 'Richmond'
    await evaluate(`[...document.querySelectorAll('.assessment-card')].find(b=>b.textContent.includes(${JSON.stringify(title)})).click()`)
    await waitFor(`document.querySelector('.instrument-heading h1')?.textContent===${JSON.stringify(title.toUpperCase())} && !document.querySelector('[inert]')`)
    await evaluate(`Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,4000))])`)
    assert.equal(await evaluate(`document.querySelector('.instrument-form > button').disabled`), true)
    assert.equal(await evaluate(`document.querySelectorAll('.instrument-page select').length`), 0)
    assert.equal(await evaluate(`document.querySelectorAll('.discrete-slider-point.is-selected,input[type=radio]:checked').length`), 0)
    for (const width of [320, 360, 390]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true })
      await evaluate('window.scrollTo(0,0)')
      await pause(100)
      const metrics = await evaluate(`(()=>{
        const cards=[...document.querySelectorAll('.instrument-question')];
        return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,
          cards:cards.length,points:document.querySelectorAll('.discrete-slider-point').length,
          inside:cards.every(card=>{const a=card.getBoundingClientRect(),h=card.querySelector('h2').getBoundingClientRect(),d=card.querySelector('.instrument-question-divider').getBoundingClientRect();return h.top>a.top+10&&h.bottom<d.top&&h.right<=a.right&&h.left>=a.left}),
          font:document.fonts.check('800 20px Nunito')};})()`)
      assert.ok(metrics.scrollWidth <= width, `Desbordamiento ${id} ${width}: ${JSON.stringify(metrics)}`)
      assert.ok(metrics.inside, `Superposición de preguntas: ${id} ${width}`)
      assert.equal(metrics.points, id === 'fagerstrom' ? 8 : 12)
      const layout = await send('Page.getLayoutMetrics')
      const screenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: layout.cssContentSize.height, scale: 1 } })
      await writeFile(join(output, `${id}-${width}.png`), Buffer.from(screenshot.data, 'base64'))
      review.push({ id, ...metrics })
    }
    await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 844, deviceScaleFactor: 1, mobile: true })
    const inputCount = await evaluate(`document.querySelectorAll('.discrete-slider-input').length`)
    for (let inputIndex = 0; inputIndex < inputCount; inputIndex++) {
      for (let point = 0; point < 4; point++) {
        const location = await evaluate(`(()=>{const c=document.querySelectorAll('.discrete-slider')[${inputIndex}];c.scrollIntoView({block:'center'});const p=c.querySelectorAll('.discrete-slider-point')[${point}].getBoundingClientRect();return {x:p.x+p.width/2,y:p.y+p.height/2,label:c.querySelectorAll('.discrete-slider-labels span')[${point}].textContent}})()`)
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: location.x, y: location.y, id: 1 }] })
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await pause(50)
        assert.equal(await evaluate(`document.querySelectorAll('.discrete-slider')[${inputIndex}].querySelector('output').textContent`), location.label, `Punto táctil ${id} ${inputIndex} ${point}`)
      }
    }
    // Arrastre real del primer control del último al primer punto.
    const drag = await evaluate(`(()=>{const c=document.querySelector('.discrete-slider');c.scrollIntoView({block:'center'});return [...c.querySelectorAll('.discrete-slider-point')].map(p=>{const r=p.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})})()`)
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...drag[3], id: 1 }] })
    for (let i = 2; i >= 0; i--) await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...drag[i], id: 1 }] })
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await pause(50)
    assert.equal(await evaluate(`document.querySelector('.discrete-slider-input').value`), '0')
    // Teclado nativo: End y Home conservan las alternativas y sus puntuaciones.
    for (let inputIndex = 0; inputIndex < inputCount; inputIndex++) {
      await evaluate(`document.querySelectorAll('.discrete-slider-input')[${inputIndex}].focus()`)
      const key = id === 'fagerstrom' && inputIndex === 1 ? 'Home' : 'End'
      const keyCode = key === 'Home' ? 36 : 35
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: keyCode })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: keyCode })
      await pause(50)
      assert.equal(await evaluate(`document.querySelectorAll('.discrete-slider-input')[${inputIndex}].value`), key === 'Home' ? '0' : '3')
    }
    await evaluate(`for(const group of document.querySelectorAll('.instrument-options')){const input=group.querySelector('input[value=yes]')??group.querySelector('input[value=first]');input.click()}`)
    assert.equal(await evaluate(`document.querySelector('.instrument-form > button').disabled`), false)
    await evaluate('window.scrollTo(0,0)')
    const selectedLayout = await send('Page.getLayoutMetrics')
    const selectedCapture = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 360, height: selectedLayout.cssContentSize.height, scale: 1 } })
    await writeFile(join(output, `${id}-selected-360.png`), Buffer.from(selectedCapture.data, 'base64'))
    await evaluate(`document.querySelector('.instrument-form > button').click()`)
    await waitFor(`!!document.querySelector('.assessment-card') && !document.querySelector('[inert]')`)
    assert.ok(await evaluate(`[...document.querySelectorAll('.assessment-card')].find(b=>b.textContent.includes(${JSON.stringify(title)})).textContent.includes('10/10')`))
    // Volver a abrir conserva todas las respuestas elegidas.
    await evaluate(`[...document.querySelectorAll('.assessment-card')].find(b=>b.textContent.includes(${JSON.stringify(title)})).click()`)
    await waitFor(`!!document.querySelector('.instrument-page') && !document.querySelector('[inert]')`)
    assert.equal(await evaluate(`document.querySelectorAll('.discrete-slider-point.is-selected').length`), inputCount)
    assert.equal(await evaluate(`document.querySelector('.instrument-form > button').disabled`), false)
    await evaluate(`document.querySelector('.onboarding-header button').click()`)
    await waitFor(`!!document.querySelector('.assessment-card') && !document.querySelector('[inert]')`)
  }
  await writeFile(join(output, 'verification.json'), JSON.stringify(review, null, 2))
  console.log(JSON.stringify({ status: 'PASS', checks: '320/360/390 px, preguntas dentro de tarjetas, sin desbordamiento ni dropdown, sin respuestas iniciales, toque en todos los puntos, arrastre, teclado, puntajes máximos 10/10 y edición conservada', review }, null, 2))
} finally {
  socket?.close()
  if (chrome && chrome.exitCode === null) {
    const exited = once(chrome, 'exit')
    chrome.kill()
    await Promise.race([exited, pause(3000)])
  }
  await server.close()
  // Solo se elimina el perfil temporal creado por esta prueba.
  if (resolve(profile).startsWith(resolve(tmpdir()) + sep) && basename(profile).startsWith('sinumo-ui-')) {
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
}
