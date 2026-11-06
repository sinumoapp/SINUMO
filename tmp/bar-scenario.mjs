import tracking from './home-scenario.mjs'

export default async function verify(args) {
  await tracking(args)
  const { evaluate, send, assert, waitFor, pause, writeFile, join, output, browserErrors } = args
  const results = []
  const collapsed = () => waitFor(`!!document.querySelector('.home-bottom-nav--collapsed')`)
  const expanded = () => waitFor(`!document.querySelector('.home-bottom-nav--collapsed')`)
  const scroll = async y => { await evaluate(`window.scrollTo(0,${y})`);await pause(60) }
  const tap = async (x,y) => {
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  const screenshot = async name => {
    const result = await send('Page.captureScreenshot',{format:'png'})
    await writeFile(join(output,`${name}.png`),Buffer.from(result.data,'base64'))
  }
  const geometry = () => evaluate(`(()=>{
    const nav=document.querySelector('.home-bottom-nav'),sos=nav.querySelector('.home-sos-circle');
    const visible=e=>{const r=e.getBoundingClientRect();return Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))/r.height};
    return {icons:[...nav.querySelectorAll('.home-nav-icon')].map(e=>({visible:visible(e),opacity:Number(getComputedStyle(e).opacity)})),sos:visible(sos),sosOpacity:Number(getComputedStyle(sos).opacity),buttons:nav.querySelectorAll('button').length,overflow:document.documentElement.scrollWidth>innerWidth,labels:[...nav.querySelectorAll('.home-nav-label')].map(e=>Number(getComputedStyle(e).opacity))}
  })()`)
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
  await evaluate(`window.barButtons=[...document.querySelectorAll('.home-nav-button')];void 0`)
  for (const width of [320, 360, 390, 430]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true })
    await scroll(0);await expanded();await pause(340)
    await screenshot(`expanded-${width}`)
    const full=await geometry()
    assert.ok(full.icons.every(e=>e.visible===1 && e.opacity===1));assert.equal(full.sos,1)
    await scroll(430);await collapsed();await pause(360)
    const hidden=await geometry()
    console.log(width,hidden)
    assert.equal(hidden.buttons,5);assert.equal(hidden.overflow,false)
    assert.ok(hidden.icons.every(e=>e.visible>=.2 && e.visible<=.3 && e.opacity>=.35 && e.opacity<=.5))
    assert.ok(hidden.sos>=.47 && hidden.sos<=.53)
    assert.ok(hidden.sosOpacity>=.5 && hidden.sosOpacity<=.65)
    assert.ok(hidden.labels.every(opacity=>opacity===0))
    assert.equal(await evaluate(`document.querySelector('.home-bottom-nav').textContent.includes('Mostrar menú')`),false)
    assert.equal(await evaluate(`window.barButtons.every((b,i)=>b===document.querySelectorAll('.home-nav-button')[i])`),true)
    await screenshot(`collapsed-${width}`)
    const normal=await evaluate(`(()=>{const r=document.querySelectorAll('.home-nav-icon')[1].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+4}})()`)
    await tap(normal.x,normal.y);await expanded();await pause(340)
    assert.equal(await evaluate(`!!document.querySelector('.home-greeting')`),true,'El toque en un icono parcial solo expande')
    await scroll(550);await collapsed()
    await scroll(490);await expanded()
    await scroll(650);await collapsed()
    await scroll(0);await expanded()
    results.push({width,...hidden})
  }
  // Cambio de altura y espacio inferior mientras está retraída.
  await scroll(450);await collapsed()
  await evaluate(`document.querySelector('.home-bottom-nav').style.bottom='34px'`)
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:740,deviceScaleFactor:1,mobile:true})
  await pause(400)
  const safe=await geometry();assert.ok(safe.icons.every(e=>e.visible>=.2&&e.visible<=.3));assert.ok(safe.sos>=.47&&safe.sos<=.53)
  await evaluate(`document.querySelector('.home-bottom-nav').style.removeProperty('bottom')`)
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
  await pause(400)
  await evaluate(`document.querySelector('.home-bottom-nav').focus()`)
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13})
  await expanded()
  assert.equal(await evaluate(`!!document.querySelector('.home-greeting')`),true)
  await evaluate(`document.activeElement.blur()`);await scroll(0);await scroll(500);await collapsed();await pause(340)
  const sos=await evaluate(`(()=>{const r=document.querySelector('.home-sos-circle').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+8}})()`)
  await tap(sos.x,sos.y)
  await waitFor(`!!document.querySelector('.sos-transition')`)
  await expanded()
  assert.equal(await evaluate(`document.querySelectorAll('.sos-particle').length`),6)
  await waitFor(`document.querySelector('.home-content h1')?.textContent==='ESTAMOS CONTIGO'`)
  assert.equal(await evaluate(`!!document.querySelector('.sos-transition')`),false)
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await evaluate(`document.querySelector('.home-nav-button').click()`)
  await waitFor(`!!document.querySelector('.home-greeting')`)
  await scroll(500);await collapsed()
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.home-bottom-nav')).transitionDuration`),'0s')
  const reducedTap=await evaluate(`(()=>{const r=document.querySelector('.home-sos-circle').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+6}})()`)
  await tap(reducedTap.x,reducedTap.y)
  await waitFor(`document.querySelector('.home-content h1')?.textContent==='ESTAMOS CONTIGO'`)
  assert.equal(await evaluate(`!!document.querySelector('.sos-transition')`),false)
  assert.deepEqual(browserErrors,[])
  await writeFile(join(output,'bar-verification.json'),JSON.stringify({status:'PASS',results,safe,consoleErrors:browserErrors},null,2))
  console.log('PASS: 320/360/390/430, iconos 25%, SOS 50%, opacidades, DOM estable, toque expande sin navegar, teclado, safe area, scroll y SOS normal/reducido.')
}
