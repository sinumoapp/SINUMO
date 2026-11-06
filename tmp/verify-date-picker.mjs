import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, join, sep, basename } from 'node:path'
import { once } from 'node:events'
import { createServer } from 'vite'

const pause = ms => new Promise(done => setTimeout(done, ms))
const output = resolve('tmp/date-review')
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

  const clickText = async (selector, text) => evaluate('[...document.querySelectorAll('+JSON.stringify(selector)+')].find(e=>e.textContent.trim()==='+JSON.stringify(text)+').click()')
  await clickText('.onboarding-header button','Saltar por ahora')
  await waitFor('!!document.querySelector("dialog[open]")')
  await waitFor('document.activeElement?.textContent.trim()==="Volver"')
  await clickText('dialog button','Saltar por ahora')
  await waitFor('document.querySelector("h1")?.textContent==="Tu consumo" && !document.querySelector("[inert]")')
  const setInput = async (selector, value) => evaluate('(()=>{const el=document.querySelector('+JSON.stringify(selector)+');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,'+JSON.stringify(value)+');el.dispatchEvent(new Event("input",{bubbles:true}));})()')
  const select = async (selector, value) => evaluate('(()=>{const el=document.querySelector('+JSON.stringify(selector)+');el.value='+JSON.stringify(value)+';el.dispatchEvent(new Event("change",{bubbles:true}));})()')
  await setInput('#consumption-daily','0')
  await setInput('#consumption-price','4500')
  await select('#start-year', '2000')
  await evaluate('document.querySelector("input[name=stopped][value=yes]").click()')
  await waitFor('!!document.querySelector("#quit-date")')
  assert.equal(await evaluate('document.querySelector(".onboarding-form > button").disabled'),false)
  assert.equal(await evaluate('document.querySelector(".support-message")!==null'),false)
  await evaluate('document.querySelector("#quit-date").click()')
  await waitFor('!!document.querySelector(".sinumo-calendar")')
  const today = await evaluate('(()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")})()')
  const future = await evaluate('(()=>{const d=new Date();d.setDate(d.getDate()+1);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")})()')
  const futureDisabled = await evaluate(`(()=>{const b=document.querySelector('[data-day="${future}"] button');return !b||b.disabled||b.getAttribute('aria-disabled')==='true'})()`)
  assert.equal(futureDisabled,true)
  assert.equal(await evaluate('document.querySelector(".rdp-button_next").disabled || document.querySelector(".rdp-button_next").getAttribute("aria-disabled")==="true"'),true)
  const report = []
  for(const width of [320,360,390]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true})
    await evaluate('window.scrollTo(0,0)')
    await pause(100)
    const metrics=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,dayTargets:[...document.querySelectorAll(".rdp-day_button")].every(b=>b.getBoundingClientRect().height>=44),futureDisabled:'+futureDisabled+'})')
    assert.ok(metrics.scrollWidth<=width,JSON.stringify(metrics))
    assert.ok(metrics.dayTargets)
    const layout=await send('Page.getLayoutMetrics')
    const capture=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width,height:layout.cssContentSize.height,scale:1}})
    await writeFile(join(output,'calendar-'+width+'.png'),Buffer.from(capture.data,'base64'))
    report.push(metrics)
  }
  await send('Emulation.setDeviceMetricsOverride',{width:360,height:844,deviceScaleFactor:1,mobile:true})
  await select('.rdp-years_dropdown','2024')
  await select('.rdp-months_dropdown','1')
  await waitFor(`!!document.querySelector('[data-day="2024-02-29"] button')`)
  const dayPoint = await evaluate(`(()=>{const b=document.querySelector('[data-day="2024-02-29"] button');b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`)
  await send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{...dayPoint,id:1}]})
  await send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]})
  await waitFor('!!document.querySelector(".support-message")')
  assert.equal(await evaluate('document.querySelector("input[name=quit-date]").value'),'2024-02-29')
  assert.ok(await evaluate('document.querySelector("#quit-date").textContent.includes("29 de febrero de 2024")'))
  assert.equal(await evaluate('document.activeElement.id'),'quit-date')
  assert.equal(await evaluate('document.querySelector("dialog[open]")!==null'),false)
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".support-message")).animationName'),'none')
  await evaluate('void(globalThis.supportNode=document.querySelector(".support-message"))')
  await setInput('#consumption-price','5000')
  assert.equal(await evaluate('globalThis.supportNode===document.querySelector(".support-message")'),true)
  const layout=await send('Page.getLayoutMetrics')
  const capture=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:360,height:layout.cssContentSize.height,scale:1}})
  await writeFile(join(output,'support-360.png'),Buffer.from(capture.data,'base64'))
  await evaluate('document.querySelector(".support-message button").click()')
  assert.equal(await evaluate('document.querySelector(".support-message")!==null'),false)
  assert.equal(await evaluate('document.activeElement.id'),'quit-date')
  await setInput('#consumption-price','6500')
  assert.equal(await evaluate('document.querySelector(".support-message")!==null'),false)
  await evaluate('document.querySelector("input[name=stopped][value=no]").click()')
  assert.equal(await evaluate('document.querySelector("#quit-date")!==null'),false)
  await evaluate('document.querySelector("input[name=stopped][value=yes]").click()')
  assert.equal(await evaluate('document.querySelector("input[name=quit-date]").value'),'2024-02-29')
  assert.equal(await evaluate('document.querySelector(".support-message")!==null'),false)
  await evaluate('document.querySelector(".sinumo-date-clear").click()')
  assert.equal(await evaluate('document.querySelector("input[name=quit-date]").value'),'')
  assert.equal(await evaluate('document.querySelector(".onboarding-form > button").disabled'),false)
  await evaluate('document.querySelector("#quit-date").focus()')
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowDown',code:'ArrowDown',windowsVirtualKeyCode:40})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowDown',code:'ArrowDown',windowsVirtualKeyCode:40})
  await waitFor('!!document.querySelector(".sinumo-calendar")')
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37})
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r'})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13})
  await waitFor('!document.querySelector(".sinumo-calendar")')
  const keyboardDate=await evaluate('document.querySelector("input[name=quit-date]").value')
  assert.ok(keyboardDate&&keyboardDate<=today)
  assert.equal(await evaluate('document.querySelector(".support-message")!==null'),false)
  await evaluate('document.querySelector("#quit-date").click()')
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
  assert.equal(await evaluate('document.querySelector(".sinumo-calendar")!==null'),false)
  assert.equal(await evaluate('document.activeElement.id'),'quit-date')
  await evaluate('document.querySelector(".onboarding-form > button").click()')
  await waitFor('document.querySelector("h1")?.textContent==="PERSONALIZA TU EXPERIENCIA"&&!document.querySelector("[inert]")')
  await evaluate('document.querySelector(".onboarding-header button").click()')
  await waitFor('document.querySelector("h1")?.textContent==="Tu consumo"&&!document.querySelector("[inert]")')
  assert.equal(await evaluate('document.querySelector("input[name=quit-date]").value'),keyboardDate)
  assert.equal(await evaluate('document.querySelector(".support-message")!==null'),false)
  console.log(JSON.stringify({status:'PASS',checks:'fecha opcional, bloqueo futuro, d?a/mes/a?o, bisiesto, formato es-CL, teclado/Escape/foco, mensaje una vez sin modal ni reinicios, borrar, conservar al volver',report},null,2))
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
