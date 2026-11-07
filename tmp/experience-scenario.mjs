export async function seed({send}) {
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
    if(!['http:','https:'].includes(location.protocol))return;
    const nativeInterval=setInterval;window.tipTicks=[];window.setInterval=(fn,ms,...args)=>{if(ms===900000)window.tipTicks.push(fn);return nativeInterval(fn,ms,...args)};
    let created=false;const request=indexedDB.open('sinumo-local',1);
    request.onerror=event=>event.preventDefault();
    request.onupgradeneeded=()=>{created=true;for(const name of ['profile','clinical','consumption','referencePeriods','dailyRecords','episodes','onboarding','metadata'])request.result.createObjectStore(name,{keyPath:name==='dailyRecords'?'date':'id'})};
    request.onsuccess=()=>{const db=request.result;if(!created){db.close();return}const now=new Date(),past=new Date(now.getFullYear(),now.getMonth(),now.getDate()-1,12),date=past.getFullYear()+'-'+String(past.getMonth()+1).padStart(2,'0')+'-'+String(past.getDate()).padStart(2,'0');const tx=db.transaction([...db.objectStoreNames],'readwrite');
      for(const [name,value] of Object.entries({profile:{avatarId:'avatar_03',nickname:'Alex',gender:'otro'},clinical:{answers:{fagerstrom:{},richmond:{},readiness:{}},results:{fagerstrom:null,richmond:null},completed:{fagerstrom:false,richmond:false,readiness:false},readinessStage:'preparation',readinessEvaluatedAt:now.toISOString()},consumption:{values:{daily:'10',price:'5000',packSize:'20',startYear:'2000',stopped:'no',quitDate:''},completed:true},onboarding:{completed:true,completedAt:now.toISOString(),page:'dashboard',skipped:{process:true,consumption:false}},metadata:{profileCreatedAt:now.toISOString(),trackingStartedOn:date}}))tx.objectStore(name).put({id:'current',value});
      tx.objectStore('referencePeriods').put({id:'initial_'+date,validFrom:date,daily:10,price:5000,packSize:20});tx.objectStore('dailyRecords').put({date,total:9,mode:'daily_total',status:'confirmed',closed:true,confirmedAt:now.toISOString(),updatedAt:now.toISOString(),referenceId:'initial_'+date,extension:'preservar'});tx.oncomplete=()=>db.close();tx.onerror=()=>db.close();
    }
  })()`})
}

export default async function verify({assert,send,evaluate,waitFor,pause,writeFile,join,output,browserErrors,base}) {
  const settled=()=>waitFor(`!document.querySelector('.home-content[inert]')&&!document.querySelector('.advice-page[inert]')`)
  const click=(selector,text)=>evaluate(`[...document.querySelectorAll(${JSON.stringify(selector)})].find(e=>e.textContent.trim()===${JSON.stringify(text)}).click()`)
  const screenshot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(output,`${name}.png`),Buffer.from(r.data,'base64'))}
  const read=()=>evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,names=[...db.objectStoreNames],tx=db.transaction(names),data={version:db.version};for(const name of names)tx.objectStore(name).getAll().onsuccess=e=>data[name]=e.target.result;tx.oncomplete=()=>{db.close();resolve(data)}}})`)
  const input=(selector,value)=>evaluate(`(()=>{const e=document.querySelector('${selector}');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'${value}');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  await waitFor(`document.querySelector('.storage-notice')?.textContent.includes('Guardado')`)
  const migrated=await read()
  assert.equal(migrated.version,3);assert.equal(migrated.profile[0].value.nickname,'Alex');assert.equal(migrated.dailyRecords.length,1);assert.equal(migrated.dailyRecords[0].extension,'preservar')
  assert.equal(migrated.dailyRecords[0].emotionId,undefined);assert.equal(migrated.favoriteTips.length,0)
  assert.equal(await evaluate(`document.querySelector('.home-metric--avoided strong').textContent`),'1')
  await evaluate(`window.popCount=0;document.addEventListener('animationstart',e=>{if(e.animationName==='home-widget-pop')window.popCount++});window.widgets=[...document.querySelectorAll('.home-widget-entry')];void 0`)
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
  await pause(1100)
  const count=await evaluate(`window.popCount`);assert.equal(count,7)
  await evaluate(`window.tipTicks.at(-1)()`);await pause(60)
  assert.equal(await evaluate(`window.popCount`),count)
  assert.equal(await evaluate(`window.widgets.every((e,i)=>e===document.querySelectorAll('.home-widget-entry')[i])`),true)
  const title=await evaluate(`document.querySelector('.home-numo h2').textContent`)
  await evaluate(`document.querySelector('.home-numo').focus()`)
  await send('Page.bringToFront')
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13})
  await waitFor(`!!document.querySelector('.advice-detail')`);await settled()
  assert.equal(await evaluate(`document.querySelector('.advice-detail h2').textContent`),title)
  await evaluate(`window.tipTicks.at(-1)()`);await pause(60)
  assert.equal(await evaluate(`document.querySelector('.advice-detail h2').textContent`),title)
  assert.ok(await evaluate(`document.querySelector('.advice-review').textContent.includes('pendiente de revisión')`))
  await evaluate(`window.realPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==='favoriteTips')throw new DOMException('Fallo simulado','QuotaExceededError');return window.realPut.apply(this,args)};void 0`)
  await evaluate(`document.querySelector('.advice-favorite').click()`)
  await waitFor(`!!document.querySelector('.advice-detail [role="alert"]')`)
  assert.equal(await evaluate(`document.querySelector('.advice-favorite').getAttribute('aria-pressed')`),'false')
  await evaluate(`IDBObjectStore.prototype.put=window.realPut;void 0`)
  await click('.storage-notice button','Reintentar guardado')
  await waitFor(`document.querySelector('.advice-favorite').getAttribute('aria-pressed')==='true'`)
  assert.equal(await evaluate(`!!document.querySelector('.advice-detail [role="alert"]')`),false)
  const favoriteId=await evaluate(`document.querySelector('.advice-detail').dataset.tipId`)
  for(const width of [320,360,390]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});await pause(40)
    assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false)
    await screenshot(`advice-${width}`)
  }
  await click('.advice-actions button','Explorar consejos');await settled()
  assert.equal(await evaluate(`document.querySelectorAll('.advice-list-item').length`),15)
  await evaluate(`document.querySelector('[data-tip-id="numo-001"]').click()`);await settled()
  assert.equal(await evaluate(`document.querySelector('.advice-favorite').getAttribute('aria-pressed')`),favoriteId==='numo-001'?'true':'false')
  if(favoriteId!=='numo-001'){await evaluate(`document.querySelector('.advice-favorite').click()`);await waitFor(`document.querySelector('.advice-favorite').getAttribute('aria-pressed')==='true'`)}
  await evaluate(`document.querySelector('.advice-favorite').click()`);await waitFor(`document.querySelector('.advice-favorite').getAttribute('aria-pressed')==='false'`)
  assert.equal((await read()).favoriteTips.some(t=>t.id==='numo-001'),false)
  await evaluate(`document.querySelector('.advice-favorite').click()`);await waitFor(`document.querySelector('.advice-favorite').getAttribute('aria-pressed')==='true'`)
  await click('.advice-actions button','Mis consejos guardados');await settled()
  assert.ok(await evaluate(`document.querySelectorAll('.advice-list-item').length>=1`))
  await send('Page.navigate',{url:'about:blank'});await send('Page.navigate',{url:base})
  await waitFor(`!!document.querySelector('.home-numo')`)
  assert.ok((await read()).favoriteTips.some(t=>t.id===favoriteId))
  await evaluate(`document.querySelector('.home-record-cta').click()`);await settled()
  await evaluate(`document.querySelector('.daily-history button').click()`)
  await waitFor(`document.querySelector('#daily-total').value==='9'`)
  assert.equal(await evaluate(`document.querySelector('.emotion-field-trigger').textContent.includes('Elegir emoción')`),true)
  await evaluate(`document.querySelector('.emotion-field-trigger').scrollIntoView({block:'center'})`)
  await evaluate(`window.closeFlashes=[];const animate=Element.prototype.animate;window.originalExperienceAnimate=animate;Element.prototype.animate=function(...args){const animation=animate.apply(this,args);if(this.classList.contains('emotion-dialog')){const el=this,cancel=animation.cancel.bind(animation);animation.cancel=function(){const before=Number(getComputedStyle(el).opacity),phase=el.dataset.motion;cancel();if(['closing','closed'].includes(phase)&&before<.05&&Number(getComputedStyle(el).opacity)>.95&&el.open&&el.isConnected)window.closeFlashes.push(phase)}}return animation};void 0`)
  await evaluate(`document.querySelector('.emotion-field-trigger').click()`)
  await waitFor(`document.querySelector('.emotion-dialog')?.dataset.motion==='open'`)
  assert.equal(await evaluate(`document.querySelectorAll('.emotion-option').length`),8)
  const targets=[['calm','rgb(201, 234, 229)'],['stressed','rgb(249, 219, 214)'],['anxious','rgb(245, 229, 185)'],['sad','rgb(217, 229, 248)'],['happy','rgb(252, 233, 185)'],['bored','rgb(232, 224, 246)'],['other','rgb(238, 229, 251)'],['unknown','rgb(233, 231, 239)']]
  for(let index=0;index<targets.length;index++){
    await evaluate(`document.querySelectorAll('.emotion-option')[${index}].scrollIntoView({block:'nearest'})`)
    const origin=await evaluate(`(()=>{const b=document.querySelectorAll('.emotion-option')[${index}].getBoundingClientRect(),r=document.querySelector('.emotion-background').getBoundingClientRect();return {x:b.left+b.width/2-r.left,y:b.top+b.height/2-r.top}})()`)
    await evaluate(`document.querySelectorAll('.emotion-option')[${index}].click()`)
    const first=await evaluate(`document.querySelector('.emotion-ripple').getAnimations()[0].effect.getKeyframes()[0].clipPath`)
    const coords=first.match(/at ([\d.-]+)px ([\d.-]+)px/)
    assert.ok(Math.abs(Number(coords[1])-origin.x)<2);assert.ok(Math.abs(Number(coords[2])-origin.y)<2)
    await pause(620)
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('.emotion-background')).backgroundColor`),targets[index][1])
  }
  for(const index of [0,4,2,3]){await evaluate(`document.querySelectorAll('.emotion-option')[${index}].click()`);await pause(40)}
  const fixed=await evaluate(`(()=>{const r=document.querySelector('.emotion-option').getBoundingClientRect();return {x:r.left,y:r.top}})()`)
  await pause(650)
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.emotion-background')).backgroundColor`),'rgb(217, 229, 248)')
  assert.equal(await evaluate(`document.querySelectorAll('.emotion-option[aria-pressed="true"]').length`),1)
  assert.equal(await evaluate(`document.querySelectorAll('.emotion-ripple').length`),1)
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.emotion-dialog'),'::backdrop').backgroundColor`),'rgba(48, 40, 61, 0.533)')
  assert.equal(await evaluate(`document.querySelector('.emotion-ripple').getAnimations().length`),0)
  assert.ok(await evaluate(`(()=>{const r=document.querySelector('.emotion-option').getBoundingClientRect();return Math.abs(r.left-${fixed.x})<.1&&Math.abs(r.top-${fixed.y})<.1})()`))
  await pause(1400);assert.equal(await evaluate(`document.querySelector('.emotion-background').getAnimations().length`),0)
  for(const width of [320,360,390]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});await pause(60)
    assert.ok(await evaluate(`document.querySelector('.emotion-content').scrollWidth<=document.querySelector('.emotion-content').clientWidth`))
    await evaluate(`document.querySelector('.emotion-content').scrollTop=0`);await screenshot(`emotions-${width}`)
  }
  await evaluate(`(()=>{const b=document.querySelector('.emotion-confirm');b.click();b.click()})()`)
  await waitFor(`!document.querySelector('.emotion-dialog')`)
  assert.ok(await evaluate(`document.querySelector('.emotion-field-trigger').textContent.includes('Triste')`))
  assert.equal(await evaluate(`window.closeFlashes.length`),0)
  await evaluate(`Element.prototype.animate=window.originalExperienceAnimate;void 0`)
  assert.equal((await read()).dailyRecords[0].emotionId,undefined,'El campo aún no se guarda sin guardar el total')
  await input('#daily-total','0');await evaluate(`document.querySelector('.daily-confirm input').click()`)
  await click('.daily-editor button','CONFIRMAR CONSUMO DEL DÍA')
  await waitFor(`document.querySelector('.daily-saved')?.textContent.includes('0 cigarrillos')`)
  const saved=(await read()).dailyRecords[0]
  assert.equal(saved.emotionId,'sad');assert.equal(saved.total,0);assert.equal(saved.extension,'preservar')
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await evaluate(`document.querySelector('.emotion-field-trigger').click()`);await waitFor(`document.querySelector('.emotion-dialog')?.dataset.motion==='open'`)
  await evaluate(`document.querySelectorAll('.emotion-option')[4].click()`)
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.emotion-background')).backgroundColor`),'rgb(252, 233, 185)')
  assert.equal(await evaluate(`document.querySelector('.emotion-ripple').getAnimations().length`),0)
  await click('.emotion-content button','Cancelar');await waitFor(`!document.querySelector('.emotion-dialog')`)
  assert.ok(await evaluate(`document.querySelector('.emotion-field-trigger').textContent.includes('Triste')`))
  await click('.home-nav-button','INICIO');await settled()
  assert.equal(await evaluate(`document.querySelector('.home-metric--avoided strong').textContent`),'10')
  assert.equal(await evaluate(`document.querySelector('.home-metric--money strong').textContent`),'$2.500')
  await send('Page.navigate',{url:'about:blank'});await send('Page.navigate',{url:base})
  await waitFor(`!!document.querySelector('.home-numo')`)
  const final=await read()
  assert.equal(final.dailyRecords[0].emotionId,'sad');assert.deepEqual(final.clinical,migrated.clinical);assert.deepEqual(final.profile,migrated.profile)
  assert.equal(new Set(final.favoriteTips.map(t=>t.id)).size,final.favoriteTips.length)
  assert.deepEqual(browserErrors,[])
  await writeFile(join(output,process.env.SINUMO_PREVIEW_URL?'production.json':'development.json'),JSON.stringify({status:'PASS',migration:'1→3',favorites:final.favoriteTips,emotion:final.dailyRecords[0].emotionId,widgetEntries:count,consoleErrors:browserErrors},null,2))
  console.log('PASS: migración no destructiva 1→2, consejo fijo/categorías/favoritos con reintento y persistencia, emociones/colores/origen/clics rápidos, cero confirmado, compatibilidad antigua, entradas estables, móvil y movimiento reducido.')
}
