import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, join, sep, basename } from 'node:path'
import { once } from 'node:events'
import { createServer } from 'vite'

const pause = ms => new Promise(done => setTimeout(done, ms))
const output = resolve('tmp/numoneda-education-review')
await mkdir(output, { recursive: true })
const profile = await mkdtemp(join(tmpdir(), 'sinumo-ui-'))
const server = process.env.SINUMO_PREVIEW_URL ? { listen: async () => {}, httpServer: { address: () => ({ port: Number(new URL(process.env.SINUMO_PREVIEW_URL).port) }) }, close: async () => {} } : await createServer({ cacheDir: join(profile, 'vite-cache'), server: { host: '127.0.0.1', port: 0, open: false, hmr: false } })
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
    for (let attempt = 0; attempt < 250; attempt++) {
      if (await evaluate(expression)) return
      await pause(50)
    }
    throw new Error(`Espera agotada: ${expression}`)
  }
  const browserErrors = []
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data)
    if(message.method === 'Runtime.exceptionThrown') browserErrors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text)
    if(message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') browserErrors.push(message.params.args.map(arg=>arg.value??arg.description).join(' '))
  })
  await send('Runtime.enable')
  await send('Page.enable')
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  await send('Emulation.setDeviceMetricsOverride', {width:320,height:640,deviceScaleFactor:1,mobile:true})
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
  const scenario = await import(process.env.SINUMO_EDUCATION_MEDIA ? './educational-player-scenario.mjs' : process.env.SINUMO_EDUCATION_ONBOARDING ? './numoneda-onboarding-scenario.mjs' : process.env.SINUMO_EDUCATION_PRODUCTION ? './education-production-scenario.mjs' : './numoneda-education-scenario.mjs')
  await scenario.seed({send})
  await send('Page.navigate', { url: base })
  console.log('Aplicación abierta')
  await waitFor(process.env.SINUMO_EDUCATION_ONBOARDING ? `!!document.querySelector('.personalized-welcome')` : `!!document.querySelector('.home-screen')`).catch(async error => { console.log(JSON.stringify({browserErrors,body:await evaluate(`document.body.innerText.slice(0,600)`)}));throw error })
  await scenario.default({assert,send,evaluate,waitFor,pause,writeFile,join,output,browserErrors,base,production:Boolean(process.env.SINUMO_PREVIEW_URL)})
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
