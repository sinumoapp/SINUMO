import { backupFixture } from './backup-fixture.mjs'
const password='Tres montañas azules! 42'
function seedSource(payload) {
  return `(()=>{if(!['http:','https:'].includes(location.protocol)||sessionStorage.backupSeeded)return;const payload=${JSON.stringify(payload)},r=indexedDB.open('sinumo-local',5);r.onupgradeneeded=()=>{for(const n of Object.keys(payload.stores))r.result.createObjectStore(n,{keyPath:n==='dailyRecords'?'date':'id'})};r.onsuccess=()=>{const db=r.result,t=db.transaction(Object.keys(payload.stores),'readwrite');for(const [n,rows]of Object.entries(payload.stores))for(const row of rows)t.objectStore(n).put(row);localStorage.setItem('sinumo.motives-garden.v1',JSON.stringify(payload.garden));localStorage.setItem('sinumo:dev:modules:v1',JSON.stringify({enabled:false,completed:['medical'],selected:'medical'}));t.oncomplete=()=>{sessionStorage.backupSeeded='yes';db.close()}}})()`
}
export async function seed({send}) { await send('Page.addScriptToEvaluateOnNewDocument',{source:seedSource(backupFixture('Origen de prueba'))}) }
export default async function({assert,send,evaluate,waitFor,pause,writeFile,readFile,readdir,mkdir,join,output,browserErrors,base}) {
  const click=(selector,ev=evaluate)=>ev(`document.querySelector(${JSON.stringify(selector)}).click()`)
  const type=(selector,value,ev=evaluate)=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  const snapshot=(ev=evaluate)=>ev(`(async()=>{const s=await import('/src/services/backupStorage.js');const c=await s.captureBackup();return {stores:c.payload.stores,garden:c.payload.garden,raw:c.raw}})()`)
  const settle=async(ev=evaluate)=>{for(let i=0;i<35;i++){await ev(`document.querySelector('.achievement-toast button')?.click();document.querySelector('.numoneda-reward button')?.click()`);await pause(50)}}
  const settings=async(ev=evaluate,wait=waitFor)=>{
    await click('.home-profile-button',ev);await wait(`!!document.querySelector('.profile-drawer[open]')`)
    await ev(`[...document.querySelectorAll('.profile-menu-item')].find(b=>b.textContent.includes('CONFIGURACI')).click()`)
    await wait(`!!document.querySelector('.settings-backup')&&!document.querySelector('.home-content[inert]')`)
  }
  await settle();await settings()
  const original=await snapshot()
  assert.ok(original.stores.walletInventory[0].equipped)
  const downloads=join(output,'download-'+Date.now());await mkdir(downloads,{recursive:true})
  await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads},null)
  await evaluate(`window.showSaveFilePicker=undefined`)
  const filesBefore=await readdir(downloads)
  await click('.backup-actions button:first-child');await waitFor(`document.querySelector('.backup-dialog')?.dataset.motion==='open'`)
  await type('[name="backupPassword"]',password);await type('[name="backupConfirmation"]',password)
  await evaluate(`globalThis.originalBackupDerive=crypto.subtle.deriveKey.bind(crypto.subtle);crypto.subtle.deriveKey=async(...args)=>{await new Promise(r=>setTimeout(r,650));return globalThis.originalBackupDerive(...args)}`)
  await click('.backup-dialog [type="submit"]')
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
  assert.equal(await evaluate(`!!document.querySelector('.backup-dialog[open]')`),true)
  await waitFor(`document.querySelector('.backup-dialog [role="status"]')?.textContent.includes('solicitó')`)
  await evaluate(`crypto.subtle.deriveKey=globalThis.originalBackupDerive;delete globalThis.originalBackupDerive`)
  let downloaded
  for(let i=0;i<50;i++){downloaded=(await readdir(downloads)).find(name=>name.endsWith('.sinumo')&&!filesBefore.includes(name));if(downloaded)break;await pause(100)}
  assert.ok(downloaded,'Actual encrypted download must exist')
  const path=join(downloads,downloaded),text=await readFile(path,'utf8')
  assert.equal(text.includes('Origen de prueba'),false);assert.equal(text.includes('Un motivo privado'),false)
  const decrypted=await evaluate(`import('/src/services/backupCrypto.js').then(m=>m.decryptBackup(${JSON.stringify(text)},${JSON.stringify(password)}))`)
  assert.equal(decrypted.stores.profile[0].value.nickname,'Origen de prueba')
  assert.equal(Object.hasOwn(decrypted.stores,'simulation'),false)
  assert.deepEqual(await snapshot(),original)
  console.log('PASS: encrypted UI download, exact roundtrip, no DEV or cache data')
  // A second browser context has independent IndexedDB, localStorage and locks.
  const {browserContextId}=await send('Target.createBrowserContext')
  const {targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId})
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true})
  const bsend=(method,params={})=>send(method,params,sessionId)
  const beval=async expression=>{const r=await bsend('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value}
  const bwait=async expression=>{for(let i=0;i<250;i++){if(await beval(expression))return;await pause(50)}throw new Error('Second-profile wait: '+expression)}
  await bsend('Runtime.enable');await bsend('Page.enable')
  const destination=backupFixture('Destino de prueba');destination.garden.plants=[];destination.stores.walletInventory[0].equipped=false
  await bsend('Page.addScriptToEvaluateOnNewDocument',{source:seedSource(destination)})
  await bsend('Page.navigate',{url:base});await bwait(`!!document.querySelector('.home-profile-button')`);await settle(beval)
  let before=await snapshot(beval)
  const simBefore=await beval(`localStorage.getItem('sinumo:dev:modules:v1')`)
  await beval(`globalThis.testBackupPayload=${JSON.stringify(decrypted)}`)
  // Fail the cross-storage write after the IndexedDB replacement committed.
  const quota=await beval(`(async()=>{const old=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='sinumo.motives-garden.v1'&&v.includes('fixture-flower'))throw new DOMException('Fixture quota','QuotaExceededError');return old.call(this,k,v)};try{await(await import('/src/services/backupStorage.js')).restoreBackup(globalThis.testBackupPayload);return 'unexpected'}catch(e){return e.message}finally{Storage.prototype.setItem=old}})()`)
  assert.ok(quota.includes('recuperaron'),quota);assert.deepEqual(await snapshot(beval),before)
  // Fail a put midway through the same all-stores transaction.
  const aborted=await beval(`(async()=>{const old=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(row,...args){if(this.name==='profile'&&row.value.nickname==='Origen de prueba')throw new DOMException('Fixture abort','DataError');return old.call(this,row,...args)};try{await(await import('/src/services/backupStorage.js')).restoreBackup(globalThis.testBackupPayload);return 'unexpected'}catch(e){return e.message}finally{IDBObjectStore.prototype.put=old}})()`)
  assert.ok(aborted.includes('recuperaron'),aborted);assert.deepEqual(await snapshot(beval),before)
  // Failure to persist the safety copy prevents any destructive operation.
  await beval(`(async()=>{const old=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(row,...args){if(row.id==='backup-restore-journal')throw new DOMException('Fixture clone','DataCloneError');return old.call(this,row,...args)};try{await(await import('/src/services/backupStorage.js')).restoreBackup(globalThis.testBackupPayload)}catch{}finally{IDBObjectStore.prototype.put=old}})()`)
  assert.deepEqual(await snapshot(beval),before)
  // Interrupt rollback itself: the encrypted journal must survive, and startup
  // must repair the mixed state before any UI or reward reconciliation.
  const fatal=await beval(`(async()=>{const oldPut=Storage.prototype.setItem,oldDelete=IDBObjectStore.prototype.delete;let applied=false;Storage.prototype.setItem=function(k,v){if(k==='sinumo.motives-garden.v1'){if(applied)throw new DOMException('Fixture rollback quota','QuotaExceededError');if(v.includes('fixture-flower'))applied=true}return oldPut.call(this,k,v)};IDBObjectStore.prototype.delete=function(k){if(k==='backup-restore-journal')throw new DOMException('Fixture commit failure','DataError');return oldDelete.call(this,k)};try{await(await import('/src/services/backupStorage.js')).restoreBackup(globalThis.testBackupPayload);return false}catch(e){return e.recoveryRequired===true}finally{Storage.prototype.setItem=oldPut;IDBObjectStore.prototype.delete=oldDelete}})()`)
  assert.equal(fatal,true)
  await bsend('Page.navigate',{url:base});await bwait(`!!document.querySelector('.home-profile-button')`);await settle(beval)
  assert.deepEqual(await snapshot(beval),before)
  await beval(`globalThis.testBackupPayload=${JSON.stringify(decrypted)}`)
  // Emulate an interrupted operation after BOTH writes, before commit marker.
  await beval(`(async()=>{const {captureBackup}=await import('/src/services/backupStorage.js'),{sealRecovery}=await import('/src/services/backupCrypto.js'),{openDatabase,completedTransaction}=await import('/src/services/indexedDb.js');const previous=await captureBackup(),sealed=await sealRecovery(previous),db=await openDatabase(),t=db.transaction(Object.keys(globalThis.testBackupPayload.stores),'readwrite'),done=completedTransaction(t);for(const[n,rows]of Object.entries(globalThis.testBackupPayload.stores)){if(n==='metadata')for(const key of ['current','achievementEvidence','guided-tours'])t.objectStore(n).delete(key);else t.objectStore(n).clear();for(const row of rows)t.objectStore(n).put(row)}t.objectStore('metadata').put({id:'backup-restore-journal',version:1,sealed});await done;localStorage.setItem('sinumo.motives-garden.v1',JSON.stringify(globalThis.testBackupPayload.garden))})()`)
  await bsend('Page.navigate',{url:base});await bwait(`!!document.querySelector('.home-profile-button')`);await settle(beval)
  assert.deepEqual(await snapshot(beval),before,'Startup recovery must precede React loading/rewards')
  console.log('PASS: quota rollback, transaction abort rollback, copy failure blocks replacement, interrupted startup recovery')
  await settings(beval,bwait);await click('.backup-actions button:last-child',beval);await bwait(`document.querySelector('.backup-dialog')?.dataset.motion==='open'`)
  await bsend('Emulation.setDeviceMetricsOverride',{width:320,height:640,deviceScaleFactor:1,mobile:true})
  await bsend('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  const doc=await bsend('DOM.getDocument');const input=await bsend('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'.backup-dialog input[type=file]'})
  await bsend('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[path]})
  await type('[name="backupPassword"]','Contraseña incorrecta 999',beval);await click('.backup-dialog [type="submit"]',beval);await bwait(`!!document.querySelector('.backup-dialog [role="alert"]')`)
  assert.deepEqual(await snapshot(beval),before)
  await type('[name="backupPassword"]',password,beval);await click('.backup-dialog [type="submit"]',beval);await bwait(`!!document.querySelector('.backup-preview')`)
  assert.equal(await beval(`document.querySelector('.backup-dialog [type="submit"]').disabled`),true)
  assert.equal(await beval(`document.querySelector('.backup-preview').textContent.includes('Un motivo privado')`),false)
  assert.deepEqual(await snapshot(beval),before)
  await click('[name="backupReplaceConfirmed"]',beval)
  for(let i=0;i<8;i++){
    await bsend('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await bsend('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9})
    assert.ok(await beval(`!!document.activeElement.closest('.backup-dialog')`))
  }
  const previewShot=await bsend('Page.captureScreenshot',{format:'png'});await writeFile(join(output,'restore-preview-mobile.png'),Buffer.from(previewShot.data,'base64'))
  assert.ok(await beval(`document.documentElement.scrollWidth<=innerWidth`))
  // A live same-profile tab holds a shared session: restoration must refuse.
  const other=await send('Target.createTarget',{url:base,browserContextId});await pause(1800)
  await click('.backup-dialog [type="submit"]',beval);await bwait(`document.querySelector('.backup-dialog [role="alert"]')?.textContent.includes('otras pestañas')`)
  assert.deepEqual(await snapshot(beval),before)
  await send('Target.closeTarget',{targetId:other.targetId});await pause(250)
  await beval(`document.querySelector('.backup-dialog [type="submit"]').click();document.querySelector('.backup-dialog [type="submit"]').click()`)
  await bwait(`!document.querySelector('.backup-dialog')&&!!document.querySelector('.home-profile-button')`);await settle(beval)
  const after=await snapshot(beval)
  assert.deepEqual(after.stores,decrypted.stores);assert.deepEqual(after.garden,decrypted.garden)
  assert.equal(await beval(`document.querySelector('.home-greeting').textContent.includes('Origen de prueba')`),true)
  assert.equal(await beval(`localStorage.getItem('sinumo:dev:modules:v1')`),simBefore)
  const coins=after.stores.walletTransactions.length
  await bsend('Page.navigate',{url:base});await bwait(`!!document.querySelector('.home-profile-button')`);await settle(beval)
  assert.equal((await snapshot(beval)).stores.walletTransactions.length,coins)
  assert.deepEqual(await snapshot(),original,'The original independent profile is unchanged')
  assert.deepEqual(browserErrors,[])
  const shot=await bsend('Page.captureScreenshot',{format:'png'});await writeFile(join(output,'restored-profile.png'),Buffer.from(shot.data,'base64'))
  await send('Target.disposeBrowserContext',{browserContextId})
  console.log('PASS: import between independent profiles, password/preview no writes, explicit replace, multi-tab refusal, reload updates state, deduplication/balance/inventory/contact/garden preserved, no console errors')
}
