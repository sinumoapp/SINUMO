export { seed } from './experience-scenario.mjs'

export default async function verify({assert,send,evaluate,waitFor,pause,writeFile,join,output,browserErrors}) {
  const settled=()=>waitFor(`!document.querySelector('.home-content[inert]')`)
  const nav=id=>evaluate(`document.querySelector('.home-nav-button:nth-child(${id})').click()`)
  const read=()=>evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,names=[...db.objectStoreNames],tx=db.transaction(names),out={};for(const name of names)tx.objectStore(name).getAll().onsuccess=e=>out[name]=e.target.result;tx.oncomplete=()=>{db.close();resolve(out)}}})`)
  await waitFor(`document.querySelector('.storage-notice')?.textContent.includes('Guardado')`)
  const before=await read()
  assert.equal(await evaluate(`document.querySelector('.home-metric--avoided strong').textContent`),'1')
  await nav(5); await waitFor(`!!document.querySelector('.modules-page')`);await settled()
  assert.equal(await evaluate(`document.querySelector('.home-nav-button[aria-current="page"] .home-nav-label').textContent`),'Módulos')
  assert.equal(await evaluate(`document.querySelectorAll('.module-button').length`),3)
  assert.equal(await evaluate(`document.querySelectorAll('.module-button:disabled').length`),2)
  assert.equal(await evaluate(`document.querySelectorAll('.module-milestone').length`),6)
  assert.equal(await evaluate(`document.activeElement.id`),'modules-title')
  for(const width of [320,360,390]) {
    await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true})
    await evaluate(`scrollTo(0,0)`);await pause(50)
    assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false)
    let capture=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile(join(output,`modules-${width}.png`),Buffer.from(capture.data,'base64'))
    await evaluate(`scrollTo(0,document.documentElement.scrollHeight)`);await pause(50)
    assert.equal(await evaluate(`document.querySelector('.home-bottom-nav').classList.contains('home-bottom-nav--collapsed')`),false)
    assert.equal(await evaluate(`document.querySelector('.modules-footer').getBoundingClientRect().bottom<document.querySelector('.home-bottom-nav').getBoundingClientRect().top`),true)
  }
  // Teclado, sin movimiento: entrada inmediata a la vista previa.
  await evaluate(`document.querySelector('.module-button').focus()`);await send('Page.bringToFront')
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13})
  await waitFor(`!!document.querySelector('.modules-preview')`);await settled()
  assert.ok(await evaluate(`document.querySelector('.modules-preview h1').textContent.includes('Médico')`))
  assert.equal(await evaluate(`document.querySelector('.home-nav-button[aria-current="page"] .home-nav-label').textContent`),'Módulos')
  await evaluate(`document.querySelector('.modules-back').click()`);await waitFor(`!!document.querySelector('.modules-page')`);await settled()
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
  // Dobles clics no reinician ni acumulan el flip.
  await evaluate(`document.querySelector('.module-button').click();document.querySelector('.module-button').click()`)
  await pause(100)
  assert.equal(await evaluate(`document.querySelector('.module-coin').getAnimations().length`),1)
  assert.equal(await evaluate(`!!document.querySelector('.modules-preview')`),false)
  await waitFor(`!!document.querySelector('.modules-preview')`);await settled()
  await nav(5);await waitFor(`!!document.querySelector('.modules-page')`);await settled()
  // Salir durante la animación cancela su navegación pendiente.
  await evaluate(`document.querySelector('.module-button').click()`);await pause(80);await nav(1)
  await waitFor(`!!document.querySelector('.home-numo')`);await settled();await pause(1200)
  assert.equal(await evaluate(`!!document.querySelector('.home-numo')`),true)
  assert.equal(await evaluate(`document.querySelector('.home-metric--avoided strong').textContent`),'1')
  assert.deepEqual(await read(),before)
  assert.deepEqual(browserErrors,[])
  const result={status:'PASS',widths:[320,360,390],modules:3,milestones:6,indexedDBUnchanged:true,consoleErrors:browserErrors}
  await writeFile(join(output,'result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result))
}

