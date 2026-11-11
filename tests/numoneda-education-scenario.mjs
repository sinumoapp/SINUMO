export async function seed({send}, newProfile = false) {
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
 if(!['http:','https:'].includes(location.protocol)||sessionStorage.educationWalletSeeded)return;
 const freshProfile=${JSON.stringify(newProfile)};
 const names=['profile','clinical','consumption','referencePeriods','dailyRecords','episodes','onboarding','metadata','favoriteTips','preferences','achievements','notifications','notificationEvents'];
 const request=indexedDB.open('sinumo-local',4);
 request.onupgradeneeded=()=>{for(const name of names)request.result.createObjectStore(name,{keyPath:name==='dailyRecords'?'date':'id'})};
 request.onsuccess=()=>{const db=request.result,tx=db.transaction(names,'readwrite'),now=new Date(),past=new Date(now.getFullYear(),now.getMonth(),now.getDate()-1,12),date=past.getFullYear()+'-'+String(past.getMonth()+1).padStart(2,'0')+'-'+String(past.getDate()).padStart(2,'0');
 for(const [name,value] of Object.entries({profile:{nickname:'Prueba billetera'},clinical:{answers:{},completed:{}},consumption:{values:{daily:'10',price:'5000',packSize:'20',startYear:'2000',stopped:'no',quitDate:''},completed:true},onboarding:{completed:!freshProfile,completedAt:freshProfile?null:past.toISOString(),page:freshProfile?'welcome':'dashboard'},metadata:{profileCreatedAt:past.toISOString(),trackingStartedOn:freshProfile?null:date},preferences:{theme:'light',autoTutorials:false}}))tx.objectStore(name).put({id:'current',value});
 tx.objectStore('referencePeriods').put({id:'reference',validFrom:date,daily:10,price:5000,packSize:20});if(!freshProfile)tx.objectStore('dailyRecords').put({date,total:9,status:'pending',closed:false,extension:'preserve'});
 tx.oncomplete=()=>{sessionStorage.educationWalletSeeded='yes';db.close()};
 }
 })()`})
}
export default async function verify({assert,send,evaluate,waitFor,pause,writeFile,join,output,browserErrors,base}) {
 const click=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`)
 const read=()=>evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,t=db.transaction([...db.objectStoreNames]),out={version:db.version};for(const name of db.objectStoreNames)t.objectStore(name).getAll().onsuccess=e=>out[name]=e.target.result;t.oncomplete=()=>{db.close();resolve(out)}}})`)
 const wallet=()=>evaluate(`import('/src/services/numonedaWallet.js').then(m=>m.loadWallet())`)
 const settled=()=>waitFor(`!document.querySelector('.home-content[inert]')`)
 const dismiss=async()=>{for(let i=0;i<35;i++){if(await evaluate(`!!document.querySelector('.achievement-toast')`))await click('.achievement-toast button');if(await evaluate(`!!document.querySelector('.numoneda-reward')`))await click('.numoneda-reward button');await pause(100)}}
 const nav=async selector=>{await settled();await click(selector);await settled()}
 const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(output,name+'.png'),Buffer.from(r.data,'base64'))}
 const initial=await read();assert.equal(initial.version,5);assert.equal(initial.dailyRecords[0].extension,'preserve');assert.equal((await wallet()).balance,0)
 assert.equal(initial.walletClaims.find(row=>row.id==='reward:onboarding').status,'historical-no-credit')
 await dismiss()
 await nav('.home-nav-button:last-child');await waitFor(`document.querySelectorAll('.modules-map-item').length===9`)
 const beforeSimulation=await read()
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 for(let index=0;index<9;index++){
  const mapButton=`.modules-map-item:nth-of-type(${index+1}) .module-button`
  await evaluate(`document.querySelector(${JSON.stringify(mapButton)}).scrollIntoView({block:'center',behavior:'instant'})`)
  await click(mapButton);const scroll=await evaluate(`scrollY`)
  await click(`.modules-map-item:nth-of-type(${index+1}) .module-start`)
  if([0,3,6].includes(index)){
   await waitFor(`!!document.querySelector('.educational-player')`)
   assert.equal(await evaluate(`document.querySelectorAll('.educational-player').length`),1)
   assert.equal(await evaluate(`document.querySelectorAll('video').length`),0)
   await shot('video-pending-'+index)
   await click('[data-dev-complete]')
  }else{
   await waitFor(`!!document.querySelector('.modules-preview')`);assert.equal(await evaluate(`document.querySelectorAll('.educational-player,video').length`),0)
   await click('.modules-preview [data-dev-complete]')
  }
  await waitFor(`!!document.querySelector('.module-reward[open]')`)
  assert.ok(await evaluate(`document.querySelector('.module-reward').textContent.includes('Simulación')`))
  assert.ok(await evaluate(`document.querySelector('.reward-coins').textContent.startsWith('+${[0,3,6].includes(index)?50:15} ')`))
  if(index===8)assert.equal(await evaluate(`document.querySelector('.module-reward h2').textContent`),'¡Recorrido completado!')
  await click('.module-reward button');await waitFor(`!document.querySelector('.module-reward')`);await pause(100)
  assert.ok(Math.abs(await evaluate(`scrollY`)-scroll)<4)
  assert.equal(await evaluate(`document.querySelectorAll('.module-node--completed').length`),index+1)
  if(index<8)assert.equal(await evaluate(`document.querySelectorAll('.module-button:not(:disabled)').length`),index+2)
 }
 const afterSimulation=await read()
 for(const name of Object.keys(beforeSimulation).filter(name=>name!=='version'))assert.deepEqual(afterSimulation[name],beforeSimulation[name],name)
 assert.equal((await wallet()).educationProgress.length,0);assert.equal((await wallet()).balance,0)
 await shot('nine-nodes-completed')
 // A missing production criterion cannot be used even through the service boundary.
 assert.equal(await evaluate(`import('/src/services/numonedaWallet.js').then(async m=>{try{await m.completeEducationalContent('medical',{ended:true});return false}catch{return true}})`),true)
 await nav('.home-nav-button:first-child')
 const record=async total=>{await click('.home-record-cta');await waitFor(`document.querySelector('.record-dialog')?.dataset.motion==='open'`);await evaluate(`(()=>{const e=document.querySelector('#daily-total');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'${total}');e.dispatchEvent(new Event('input',{bubbles:true}))})()`);await click('.record-confirm');await waitFor(`!document.querySelector('.record-dialog')`)}
 await record(8);await waitFor(`document.querySelector('.home-streak strong').textContent.startsWith('1 ')`)
 assert.equal((await wallet()).balance,20);await dismiss();await record(8);assert.equal((await wallet()).balance,20)
 // Concurrent repeats use the same unique claim under a write lock.
 const concurrent=await evaluate(`(async()=>{const m=await import('/src/services/indexedDb.js'),w=await import('/src/services/numonedaWallet.js'),data=await m.loadLocalData(),record=data.records.find(r=>r.status==='confirmed');await Promise.all([m.saveDailyRecord(record),m.saveDailyRecord(record)]);return w.loadWallet()})()`)
 assert.equal(concurrent.balance,20);assert.equal(concurrent.transactions.length,1)
 await dismiss();await click('.home-profile-button');await waitFor(`!!document.querySelector('.profile-drawer[open]')`);await evaluate(`[...document.querySelectorAll('.profile-menu-item')].find(e=>e.textContent.includes('MI JARD\u00cdN')).click()`);await waitFor(`!!document.querySelector('.motives-garden')`)
 await click('.garden-add');await waitFor(`document.querySelector('.garden-dialog')?.dataset.motion==='open'`)
 await evaluate(`(()=>{const e=document.querySelector('#garden-motive-text');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'Motivo técnico de prueba');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
 await click('.garden-dialog [type="submit"]');await waitFor(`!document.querySelector('.garden-dialog')`)
 await waitFor(`new Promise(resolve=>import('/src/services/numonedaWallet.js').then(m=>m.loadWallet()).then(w=>resolve(w.balance===40)))`)
 await click('.garden-back');await settled();await dismiss()
 await click('.home-profile-button');await waitFor(`!!document.querySelector('.profile-drawer[open]')`);await evaluate(`[...document.querySelectorAll('.profile-menu-item')].find(e=>e.children[1].textContent.trim()==='NUMO').click()`);await waitFor(`!!document.querySelector('.numo-corner')`);await settled()
 assert.equal(await evaluate(`document.querySelector('[data-wallet-balance]').textContent`),'40')
 for(const width of [320,390,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<500});assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false);await shot('wallet-'+width)}
 await evaluate(`document.documentElement.dataset.theme='dark'`);await shot('wallet-dark')
 assert.equal(await evaluate(`document.querySelectorAll('.numo-item-action button').length`),0)
 const unavailable=await evaluate(`import('/src/services/numonedaWallet.js').then(async m=>{try{await m.purchaseCosmetic('numo-hat-01');return false}catch{return true}})`)
 assert.equal(unavailable,true);assert.equal((await wallet()).balance,40)
 // Test-only, in-memory approved graphics: not added to the product catalog.
 const purchased=await evaluate(`(async()=>{const catalog=await import('/src/data/numoCosmetics.js'),m=await import('/src/services/numonedaWallet.js');catalog.numoCosmetics.push({id:'test-approved',name:'Recurso técnico de prueba',category:'accessory',price:30,assetUrl:'/src/assets/images/numo-idle.png',assetReady:true,available:true});catalog.numoCosmetics.push({id:'test-competing',name:'Compra t?cnica competidora',category:'hat',price:30,assetUrl:'/src/assets/images/numo-idle.png',assetReady:true,available:true});const attempts=await Promise.allSettled([m.purchaseCosmetic('test-approved'),m.purchaseCosmetic('test-approved'),m.purchaseCosmetic('test-competing')]);if(attempts.filter(row=>row.status==='rejected').length!==1)throw new Error('Concurrent spending did not reject exactly one purchase');await m.equipCosmetic('test-approved',true);return m.loadWallet()})()`)
 assert.equal(purchased.balance,10);assert.equal(purchased.purchases.length,1);assert.equal(purchased.inventory[0].equipped,true)
 assert.equal(purchased.transactions.filter(row=>row.type==='spend').length,1)
 assert.equal(await evaluate(`(async()=>{const c=await import('/src/data/numoCosmetics.js'),m=await import('/src/services/numonedaWallet.js');c.numoCosmetics.push({id:'test-too-expensive',name:'Prueba sin saldo',category:'hat',price:30,assetUrl:'/src/assets/images/numo-idle.png',assetReady:true,available:true});try{await m.purchaseCosmetic('test-too-expensive');return false}catch{return true}})()`),true)
 await send('Page.navigate',{url:base});await waitFor(`!!document.querySelector('.home-screen')`)
 assert.equal((await wallet()).balance,10);assert.equal((await wallet()).inventory[0].equipped,true)
 assert.deepEqual(browserErrors,[])
 console.log('PASS: v4→v5 preservation, historical no-credit policy, 9 simulated nodes/3 players/6 activities/240 fake coins/no real writes, real first-record and motive rewards, concurrent deduplication, no negative/double spend, unavailable items rejected, inventory persistence, small mobile/dark, console clean')
}
