export { seed } from './experience-scenario.mjs'
export default async function verify({assert,send,evaluate,waitFor,pause,writeFile,join,output,browserErrors}) {
 const settled=()=>waitFor(`!document.querySelector('.home-content[inert]')`)
 const click=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`)
 const read=()=>evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,names=[...db.objectStoreNames],tx=db.transaction(names),out={};for(const name of names)tx.objectStore(name).getAll().onsuccess=e=>out[name]=e.target.result;tx.oncomplete=()=>{db.close();resolve(out)}}})`)
 await waitFor(`!!document.querySelector('.home-nav-button')`)
 await pause(700)

 const before=await read()
 await click('.home-nav-button:nth-child(5)');await waitFor(`!!document.querySelector('.modules-page')`);await settled()
 assert.equal(await evaluate(`document.querySelectorAll('.module-button').length`),9)
 assert.equal(await evaluate(`document.querySelectorAll('.module-button:disabled').length`),8)
 for(const width of [320,360,390,1280]) {
  await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<500})
  assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false)
  const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile(join(output,`path-${width}.png`),Buffer.from(shot.data,'base64'))
 }
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
 for(let i=0;i<9;i++) {
  await evaluate(`document.querySelectorAll('.module-button')[${i}].scrollIntoView({block:'center'});document.querySelectorAll('.module-button')[${i}].click()`)
  assert.equal(await evaluate(`!!document.querySelector('.modules-preview')`),false)
  const savedScroll=await evaluate(`window.scrollY`)
  await click('.module-action-slot .module-start')
  await waitFor(`!!document.querySelector('.modules-preview')`)
  if(i===0) {
   assert.equal(await evaluate(`JSON.parse(localStorage.getItem('sinumo:dev:modules:v1')).completed.length`),0)
  }
  await evaluate(`document.querySelector('.modules-preview .module-start').click();document.querySelector('.modules-preview .module-start').click()`)
  await waitFor(`!!document.querySelector('.module-reward[open]')`)
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('sinumo:dev:modules:v1')).completed.length`),i+1)
  if(i===3) {
   await send('Page.reload');await pause(500);await waitFor(`!!document.querySelector('.home-screen')`)
   await click('.home-nav-button:nth-child(5)');await settled()
   await waitFor(`!!document.querySelector('.module-reward[open]')`)
  }
  await click('.module-reward .module-start')
  await waitFor(`!document.querySelector('.modules-preview')`)
  await waitFor(`JSON.parse(localStorage.getItem('sinumo:dev:modules:v1')).pending===null`)
  assert.ok(Math.abs(await evaluate(`window.scrollY`)-savedScroll)<3)
  assert.equal(await evaluate(`document.querySelectorAll('.module-node--completed').length`),i+1)
  if(i<8) assert.equal(await evaluate(`document.querySelectorAll('.module-button:not(:disabled)').length`),i+2)
 }
 await evaluate(`document.querySelector('.module-button').click()`);await click('.module-action-slot .module-start')
 assert.equal(await evaluate(`document.querySelector('.modules-preview .module-start').disabled`),true)
 await click('.modules-preview .modules-back')
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
 await click('.module-button');await pause(100)
 assert.equal(await evaluate(`document.querySelector('.module-coin').getAnimations().length`),1)
 await evaluate(`document.documentElement.dataset.theme='dark'`)
 const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile(join(output,'path-dark.png'),Buffer.from(shot.data,'base64'))
 await click('.dev-tools-trigger');await waitFor(`!!document.querySelector('.dev-dialog[open]')`)
 await evaluate(`document.querySelector('.dev-dialog details').open=true`)
 assert.equal(await evaluate(`document.querySelectorAll('.dev-dialog .module-button').length`),9)
 await evaluate(`document.querySelector('.module-lab-controls button').click()`)
 assert.equal(await evaluate(`JSON.parse(localStorage.getItem('sinumo:dev:modules:v1')).completed.length`),0)
 await evaluate(`document.querySelector('.dev-dialog header button').click()`)
 await click('.module-button');await click('.module-action-slot .module-start');await click('.modules-preview .module-start')
 await click('.module-reward .module-start');await pause(150)
 assert.equal(await evaluate(`document.querySelectorAll('.path-progress--animate').length`),1)
 assert.equal(await evaluate(`document.querySelectorAll('.module-button')[1].disabled`),true)
 await pause(2100)
 assert.equal(await evaluate(`document.querySelectorAll('.module-button')[1].disabled`),false)
 assert.deepEqual(await read(),before)
 assert.deepEqual(browserErrors,[])
 const result={status:'PASS',widths:[320,360,390,1280],nodes:9,fullSequence:true,reloadRecovery:true,duplicateCompletionPrevented:true,reset:true,indexedDBUnchanged:true,consoleErrors:browserErrors}
 await writeFile(join(output,'path-result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result))
}
