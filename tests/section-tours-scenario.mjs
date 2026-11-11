import { seed as seedProfile } from './numoneda-education-scenario.mjs'
export async function seed({ send }) {
  await seedProfile({ send: (method, params) => send(method, { ...params, source: params.source.replace('autoTutorials:false', 'autoTutorials:true').replace("tx.objectStore('referencePeriods')", "tx.objectStore('metadata').put({id:'guided-tours',value:{'home-tour-v1':{id:'home-tour',version:1,status:'completed'}}});tx.objectStore('referencePeriods')") }) })
}
export default async function({ assert, send, evaluate, waitFor, pause, writeFile, join, output, browserErrors, base }) {
  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`)
  const ready = id => waitFor(`document.querySelector('.numo-tour[open]')?.dataset.stepId===${JSON.stringify(id)}&&document.querySelector('.numo-tour').dataset.ready==='true'`).catch(async error=>{console.log(await evaluate(`({body:document.body.innerText.slice(-1800),hidden:document.hidden,flags:{...document.body.dataset},targets:[...document.querySelectorAll('[data-tour-id]')].map(e=>({id:e.dataset.tourId,hidden:!!e.closest('[hidden]'),rect:{x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}})),dialogs:[...document.querySelectorAll('dialog')].map(d=>({open:d.open,ready:d.dataset.ready,step:d.dataset.stepId}))})`));throw error})
  const settled = () => waitFor(`!document.querySelector('.home-content[inert]')`)
  const read = () => evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,t=db.transaction([...db.objectStoreNames]),out={};for(const n of db.objectStoreNames)t.objectStore(n).getAll().onsuccess=e=>out[n]=e.target.result;t.oncomplete=()=>{db.close();out.metadata=out.metadata.filter(r=>r.id!=='guided-tours');resolve(out)}}})`)
  const history = () => evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,t=db.transaction('metadata');t.objectStore('metadata').get('guided-tours').onsuccess=e=>resolve(e.target.result?.value);t.oncomplete=()=>db.close()}})`)
  const next = async id => { await pause(400); await click('.numo-tour-next'); await ready(id); await pause(500) }
  const geometry = async () => {
    const g = await evaluate(`(()=>{const d=document.querySelector('.numo-tour'),r=d.querySelector('.numo-tour-card').getBoundingClientRect(),hole=d.querySelector('mask rect[fill="black"]');return{left:r.left,right:r.right,top:r.top,bottom:r.bottom,w:innerWidth,h:innerHeight,count:document.querySelectorAll('.numo-tour[open]').length,focus:!!document.activeElement.closest('.numo-tour'),hole:!!hole,scroll:document.documentElement.scrollWidth}})()`)
    assert.ok(g.left>=0&&g.right<=g.w&&g.top>=0&&g.bottom<=g.h,JSON.stringify(g));assert.equal(g.count,1);assert.equal(g.focus,true);assert.equal(g.hole,true);assert.ok(g.scroll<=g.w)
  }
  const shot = async name => { const r=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(output,name+'.png'),Buffer.from(r.data,'base64')) }
  const closeCompleted = async () => { await next('farewell');await click('.numo-tour-next');await waitFor(`!document.querySelector('.numo-tour')`);await pause(250) }
  const garden = async () => { await click('.home-profile-button');await waitFor(`!!document.querySelector('.profile-drawer')`);await evaluate(`[...document.querySelectorAll('.profile-menu-item')].find(e=>e.textContent.includes('MI JARD')).click()`);await waitFor(`!!document.querySelector('.motives-garden')`) }
  await pause(700);await evaluate(`document.querySelector('.achievement-toast button')?.click()`)
  const baseline=await read(), simulation=await evaluate(`localStorage.getItem('sinumo:dev:modules:v1')`)
  await click('.home-nav-button:last-child');await waitFor(`!!document.querySelector('.modules-map')`)
  await evaluate(`(()=>{const d=document.createElement('dialog');d.id='test-existing-modal';d.innerHTML='<button>Cerrar</button>';document.body.append(d);d.showModal()})()`);await pause(1300)
  assert.equal(await evaluate(`!!document.querySelector('.numo-tour')`),false)
  await evaluate(`document.querySelector('#test-existing-modal').close();document.querySelector('#test-existing-modal').remove()`)
  await ready('modules-path');await geometry();await next('modules-select');await geometry();await next('modules-start');await geometry()
  assert.ok(await evaluate(`document.querySelector('[data-tour-id="modules-start"]').getBoundingClientRect().bottom<document.querySelector('[data-tour-id="home-navigation"]').getBoundingClientRect().top-5`))
  assert.equal(await evaluate(`document.querySelector('[data-tour-id="modules-start"]').textContent`),'Iniciar')
  assert.equal(await evaluate(`!!document.querySelector('.educational-player,.module-reward')`),false)
  await shot('modules-start');await closeCompleted()
  assert.equal(await evaluate(`document.querySelectorAll('.module-selected').length`),0)
  assert.equal(await evaluate(`localStorage.getItem('sinumo:dev:modules:v1')`),simulation)
  await click('.modules-page > .modules-back');await settled();await click('.home-nav-button:last-child');await settled();await pause(1200)
  assert.equal(await evaluate(`!!document.querySelector('.numo-tour')`),false)
  // Preserve a legitimate selection on manual replay, including Escape.
  await click('[data-node-id="medical"] .module-button');const selectedSnapshot=await evaluate(`localStorage.getItem('sinumo:dev:modules:v1')`)
  await click('.modules-page .section-tour-help');await ready('modules-path')
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
  await waitFor(`!document.querySelector('.numo-tour')`);assert.equal(await evaluate(`document.querySelector('.module-selected')?.closest('[data-node-id]').dataset.nodeId`),'medical');assert.equal(await evaluate(`localStorage.getItem('sinumo:dev:modules:v1')`),selectedSnapshot)
  await click('.modules-page > .modules-back');await settled();await click('.home-nav-button:nth-child(4)');await ready('progress-chart');await geometry();await shot('progress-empty');await next('progress-period');await next('progress-calendar');await geometry();await closeCompleted()
  // Manual replay temporarily shows consumption while preserving calendar/30d.
  await evaluate(`document.querySelectorAll('.progress-period button')[1].click();document.querySelectorAll('.progress-tabs button')[1].click()`)
  await click('.progress-page .section-tour-help');await ready('progress-chart');await click('.numo-tour-skip');await waitFor(`!document.querySelector('.numo-tour')`)
  assert.equal(await evaluate(`document.querySelectorAll('.progress-tabs button')[1].getAttribute('aria-selected')`),'true')
  await click('.progress-tabs button:first-child');assert.equal(await evaluate(`document.querySelectorAll('.progress-period button')[1].getAttribute('aria-pressed')`),'true')
  await click('.home-nav-button:first-child');await settled();await garden();await ready('garden-welcome');await geometry();await next('garden-add');await geometry();await next('garden-flowers');await geometry()
  assert.ok(await evaluate(`document.querySelector('.numo-tour-message').textContent.includes('Cuando agregues')`))
  await next('garden-water');assert.equal(await evaluate(`!!document.querySelector('.numo-tour-example svg')`),true);await shot('garden-empty');await closeCompleted()
  assert.equal(await evaluate(`localStorage.getItem('sinumo.motives-garden.v1')`),null)
  await click('.garden-back');await settled()
  // Seed only this isolated browser fixture, never through the tutorial.
  const plants={version:2,plants:[{id:'fixture-flower',text:'Un motivo largo para comprobar el jardín desplazable y su burbuja sin modificar las fechas de riego',stage:3,position:7,variant:2,species:'sinumo-flower',firstWaterPending:true,createdAt:'2026-01-01T12:00:00.000Z',lastWateredAt:null}]}
  await evaluate(`localStorage.setItem('sinumo.motives-garden.v1',${JSON.stringify(JSON.stringify(plants))})`)
  await garden();await pause(1300);assert.equal(await evaluate(`!!document.querySelector('.numo-tour')`),false)
  await click('.motives-garden .section-tour-help');await ready('garden-welcome');await next('garden-add');await next('garden-flowers');await geometry();assert.ok(await evaluate(`document.querySelector('.pixel-viewport').scrollLeft>1000`));await shot('garden-flower')
  assert.ok(await evaluate(`(()=>{const r=document.querySelector('[data-tour-id="garden-flower"]').getBoundingClientRect();return r.left>=6&&r.right<=innerWidth-6})()`))
  await next('garden-water');await geometry();await closeCompleted()
  assert.deepEqual(await evaluate(`JSON.parse(localStorage.getItem('sinumo.motives-garden.v1'))`),plants)
  assert.equal(await evaluate(`document.querySelector('.pixel-viewport').scrollLeft`),0)
  // Replaying with reduced motion and dark theme retains all controls/focus.
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await evaluate(`document.documentElement.dataset.theme='dark'`)
  await click('.motives-garden .section-tour-help');await ready('garden-welcome');await geometry();await click('.numo-tour-skip');await waitFor(`!document.querySelector('.numo-tour')`)
  const h=await history();for(const id of ['home','modules','progress','garden'])assert.ok(['completed','skipped'].includes(h[id+'-tour-v1'].status))
  assert.deepEqual(await read(),baseline,'Only independent tutorial metadata may change')
  await click('.garden-back');await settled()
  // Remove our directly seeded fixture before reloading: otherwise the normal
  // first-motive recovery policy would legitimately reward that test fixture.
  await evaluate(`localStorage.removeItem('sinumo.motives-garden.v1')`)
  // Set a disabled preference and unseen section histories in this disposable
  // profile, then reload so we exercise the actual persisted global preference.
  await evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,t=db.transaction(['preferences','metadata'],'readwrite'),p=t.objectStore('preferences'),m=t.objectStore('metadata');p.get('current').onsuccess=e=>p.put({...e.target.result,value:{...e.target.result.value,autoTutorials:false}});m.get('guided-tours').onsuccess=e=>{const row=e.target.result;for(const key of ['garden-tour-v1','modules-tour-v1','progress-tour-v1'])delete row.value[key];m.put(row)};t.oncomplete=()=>{db.close();resolve()}}})`)
  await send('Page.navigate',{url:base});await waitFor(`!!document.querySelector('.home-screen')`);await pause(500)
  const disabledBaseline=await read()
  for(const [nav,section,first] of [['.home-nav-button:last-child','modules','modules-path'],['.home-nav-button:nth-child(4)','progress','progress-chart']]){
    await click(nav);await settled();await pause(1300);assert.equal(await evaluate(`!!document.querySelector('.numo-tour')`),false)
    await click(`.${section}-page .section-tour-help`);await ready(first);await click('.numo-tour-skip');await waitFor(`!document.querySelector('.numo-tour')`)
    await click('.home-nav-button:first-child');await settled()
  }
  await garden();await pause(1300);assert.equal(await evaluate(`!!document.querySelector('.numo-tour')`),false)
  await click('.motives-garden .section-tour-help');await ready('garden-welcome')
  for(const width of [390,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<500});await pause(300);await geometry()}
  for(let i=0;i<6;i++){await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});assert.ok(await evaluate(`!!document.activeElement.closest('.numo-tour')`))}
  await shot('garden-dark-desktop');await click('.numo-tour-skip');await waitFor(`!document.querySelector('.numo-tour')`)
  assert.equal(await evaluate(`document.activeElement===document.querySelector('.motives-garden .section-tour-help')`),true)
  assert.deepEqual(await read(),disabledBaseline)
  assert.deepEqual(browserErrors,[])
  console.log('PASS: three automatic section tours, independent persistence, replay/skip/Escape, live targets, empty garden and offscreen flower/watering, restored scroll and selection/filter, no real or simulated progress writes, mobile/dark/reduced, single overlay, console clean')
}
