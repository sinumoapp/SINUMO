import tracking from './home-scenario.mjs'

export default async function verify(args) {
  await tracking(args)
  const { evaluate, waitFor, send, pause, writeFile, join, output, assert, browserErrors } = args
  if(process.env.SINUMO_FLICKER_CONTEXT==='onboarding') {
    await evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,tx=db.transaction('onboarding','readwrite'),store=tx.objectStore('onboarding');store.get('current').onsuccess=e=>store.put({id:'current',value:{...e.target.result.value,page:'personalization',completed:false,completedAt:null}});tx.oncomplete=()=>{db.close();resolve(true)}}})`)
    await evaluate(`window.__beforeFlickerReload=true`)
    await send('Page.reload')
    await waitFor(`!window.__beforeFlickerReload&&!!document.querySelector('#profile-nickname')`)
  } else {
    await evaluate(`document.querySelector('.home-profile-button').click()`)
    await waitFor(`!!document.querySelector('.profile-drawer[open]')`)
    await evaluate(`document.querySelector('.profile-drawer-heading').click()`)
  }
  await waitFor(`!!document.querySelector('#profile-nickname')&&!document.querySelector('[inert]')`)
  await waitFor(`document.querySelector('.storage-notice')?.textContent.includes('Guardado')`)
  const selected=()=>evaluate(`document.querySelector('.profile-avatar-trigger .profile-avatar').dataset.avatarId`)
  const snapshot=()=>evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,names=['profile','clinical','consumption','onboarding','dailyRecords'],tx=db.transaction(names),data={};for(const name of names)tx.objectStore(name).getAll().onsuccess=e=>data[name]=e.target.result;tx.oncomplete=()=>{db.close();resolve(data)}}})`)
  const beforeSnapshot=await snapshot()
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
  // Instrumentación del navegador de pruebas; no se modifica el código publicado.
  await evaluate(`(()=>{
    window.flickerAudit={mounts:0,removals:0,shows:0,profileWrites:0,phases:[],cancelled:[],maxInstances:0,frames:[],monitoring:true};
    const audit=window.flickerAudit,originalAnimate=Element.prototype.animate,originalShow=HTMLDialogElement.prototype.showModal,originalPut=IDBObjectStore.prototype.put;
    window.restoreFlickerAudit=()=>{Element.prototype.animate=originalAnimate;HTMLDialogElement.prototype.showModal=originalShow;IDBObjectStore.prototype.put=originalPut;observer.disconnect();audit.monitoring=false};
    HTMLDialogElement.prototype.showModal=function(...args){if(this.classList.contains('avatar-dialog'))audit.shows++;return originalShow.apply(this,args)};
    IDBObjectStore.prototype.put=function(...args){if(this.name==='profile')audit.profileWrites++;return originalPut.apply(this,args)};
    Element.prototype.animate=function(...args){const animation=originalAnimate.apply(this,args);if(this.classList.contains('avatar-dialog')){const element=this,cancel=animation.cancel.bind(animation);animation.cancel=function(){const phase=element.dataset.motion,before=getComputedStyle(element).opacity;cancel();const after=getComputedStyle(element).opacity;if(phase==='closing'||phase==='closed')audit.cancelled.push({phase,before:Number(before),after:Number(after),open:element.open,connected:element.isConnected})}}return animation};
    const observer=new MutationObserver(records=>{for(const record of records){if(record.type==='attributes'&&record.target.classList?.contains('avatar-dialog'))audit.phases.push(record.target.dataset.motion);for(const element of record.addedNodes){if(element.nodeType===1){audit.mounts+=Number(element.matches('.avatar-dialog'))+element.querySelectorAll('.avatar-dialog').length}}for(const element of record.removedNodes){if(element.nodeType===1)audit.removals+=Number(element.matches('.avatar-dialog'))+element.querySelectorAll('.avatar-dialog').length}}audit.maxInstances=Math.max(audit.maxInstances,document.querySelectorAll('.avatar-dialog').length)});
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-motion']});
    const sample=()=>{if(!audit.monitoring)return;const dialog=document.querySelector('.avatar-dialog');if(dialog&&['closing','closed'].includes(dialog.dataset.motion))audit.frames.push({opacity:Number(getComputedStyle(dialog).opacity),open:dialog.open,animations:dialog.getAnimations().filter(a=>a.effect.target===dialog).length});requestAnimationFrame(sample)};requestAnimationFrame(sample)
  })()`)
  await send('Emulation.setCPUThrottlingRate',{rate:4})
  for(let index=0;index<8;index++) {
    await evaluate(`document.querySelector('.profile-avatar-link').click()`)
    await waitFor(`document.querySelector('.avatar-dialog')?.dataset.motion==='open'`)
    await evaluate(`document.querySelector('input[value="avatar_0${index%3+1}"]').click()`)
    await evaluate(`[...document.querySelectorAll('.avatar-dialog button')].find(b=>b.textContent==='ELEGIR AVATAR').click()`)
    await waitFor(`!document.querySelector('.avatar-dialog')`)
    await pause(80)
  }
  await send('Emulation.setCPUThrottlingRate',{rate:1})
  let opens=8,confirmations=8
  const open=async rapid=>{
    opens++
    await evaluate(`document.querySelector('.profile-avatar-link').click()`)
    await waitFor(rapid?`!!document.querySelector('.avatar-dialog[open]')`:`document.querySelector('.avatar-dialog')?.dataset.motion==='open'`)
  }
  const closed=async()=>{
    await waitFor(`!document.querySelector('.avatar-dialog')`)
    await pause(70)
    assert.equal(await evaluate(`document.querySelectorAll('.avatar-dialog').length`),0)
    assert.equal(await evaluate(`document.activeElement===document.querySelector('.profile-avatar-link')`),true)
  }
  for(const action of ['x','cancel','rapidEscape','rapidX']) {
    const saved=await selected()
    await open(action.startsWith('rapid'))
    await evaluate(`document.querySelector('input[value="avatar_09"]').click()`)
    if(action==='x'||action==='rapidX')await evaluate(`document.querySelector('.avatar-dialog-close').click()`)
    else if(action==='cancel')await evaluate(`[...document.querySelectorAll('.avatar-dialog button')].find(b=>b.textContent==='Cancelar').click()`)
    else await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
    await closed();assert.equal(await selected(),saved)
  }
  // Confirmar varias veces el mismo ID no debe ejecutar doblemente la acción.
  for(let index=0;index<3;index++) {
    await open(false)
    await evaluate(`document.querySelector('input[value="avatar_09"]').click()`)
    await evaluate(`(()=>{const b=[...document.querySelectorAll('.avatar-dialog button')].find(b=>b.textContent==='ELEGIR AVATAR');b.click();b.click();b.click()})()`)
    confirmations++;await closed();assert.equal(await selected(),'avatar_09')
  }
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  for(const action of ['x','cancel','confirm']) {
    await open(false)
    if(action==='confirm') {
      await evaluate(`document.querySelector('input[value="avatar_08"]').click()`)
      await evaluate(`(()=>{const b=[...document.querySelectorAll('.avatar-dialog button')].find(b=>b.textContent==='ELEGIR AVATAR');b.click();b.click()})()`)
      confirmations++
    } else await evaluate(action==='x'?`document.querySelector('.avatar-dialog-close').click()`:`[...document.querySelectorAll('.avatar-dialog button')].find(b=>b.textContent==='Cancelar').click()`)
    await closed()
  }
  await waitFor(`document.querySelector('.storage-notice')?.textContent.includes('Guardado')`)
  const report=await evaluate(`window.restoreFlickerAudit();window.flickerAudit`)
  assert.equal(report.maxInstances,1);assert.equal(report.mounts,opens);assert.equal(report.removals,opens);assert.equal(report.shows,opens*(process.env.SINUMO_PREVIEW_URL?1:2))
  assert.equal(report.profileWrites,confirmations)
  const afterSnapshot=await snapshot()
  assert.equal(afterSnapshot.profile[0].value.avatarId,'avatar_08')
  assert.equal(afterSnapshot.profile[0].value.nickname,beforeSnapshot.profile[0].value.nickname)
  for(const key of ['clinical','consumption','onboarding','dailyRecords'])assert.deepEqual(afterSnapshot[key],beforeSnapshot[key])
  assert.deepEqual(browserErrors,[])
  const regressions=report.cancelled.filter(item=>item.before<.05&&item.after>.95&&item.open&&item.connected)
  const opaqueClosingFrames=report.frames.filter(f=>f.open&&f.opacity>.95&&f.animations===0).length
  assert.equal(regressions.length,0);assert.equal(opaqueClosingFrames,0)
  console.log('PASS:',JSON.stringify({context:process.env.SINUMO_FLICKER_CONTEXT||'profile',opens,confirmations,mounts:report.mounts,removals:report.removals,shows:report.shows,maxInstances:report.maxInstances,profileWrites:report.profileWrites,terminalResurrections:regressions.length,opaqueClosingFrames}))
  await writeFile(join(output,`validation-${process.env.SINUMO_PREVIEW_URL?'production':'development'}-${process.env.SINUMO_FLICKER_CONTEXT||'profile'}.json`),JSON.stringify({...report,confirmations,terminalResurrections:regressions.length,opaqueClosingFrames},null,2))
}
