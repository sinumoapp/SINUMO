export async function seed({send}) {
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
 if(!['http:','https:'].includes(location.protocol)||sessionStorage.streakLayersSeeded)return;
 const names=['profile','clinical','consumption','referencePeriods','dailyRecords','episodes','onboarding','metadata','favoriteTips','preferences','achievements','notifications','notificationEvents'];
 const request=indexedDB.open('sinumo-local',4);
 request.onupgradeneeded=()=>{for(const name of names)request.result.createObjectStore(name,{keyPath:name==='dailyRecords'?'date':'id'})};
 request.onsuccess=()=>{const db=request.result,tx=db.transaction(names,'readwrite'),now=new Date(),past=new Date(now.getFullYear(),now.getMonth(),now.getDate()-1,12),date=past.getFullYear()+'-'+String(past.getMonth()+1).padStart(2,'0')+'-'+String(past.getDate()).padStart(2,'0');
 for(const [name,value] of Object.entries({profile:{nickname:'Prueba SVG'},clinical:{answers:{},completed:{}},consumption:{values:{daily:'10',price:'5000',packSize:'20',startYear:'2000',stopped:'no',quitDate:''},completed:true},onboarding:{completed:true,completedAt:past.toISOString(),page:'dashboard'},metadata:{profileCreatedAt:past.toISOString(),trackingStartedOn:date},preferences:{theme:'light',autoTutorials:false}}))tx.objectStore(name).put({id:'current',value});
 tx.objectStore('referencePeriods').put({id:'reference',validFrom:date,daily:10,price:5000,packSize:20});tx.objectStore('dailyRecords').put({date,total:9,mode:'daily_total',status:'confirmed',closed:true,confirmedAt:past.toISOString(),updatedAt:past.toISOString(),referenceId:'reference',extension:'preserve'});
 tx.oncomplete=()=>{sessionStorage.streakLayersSeeded='yes';db.close()};
 }
 })()`})
}
export default async function verify({assert,send,evaluate,waitFor,pause,writeFile,join,output,browserErrors,base}) {
 const click=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`)
 const state=()=>evaluate(`document.querySelector('.home-streak .streak-flame').dataset.animation`)
 const read=()=>evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,t=db.transaction([...db.objectStoreNames]),out={};for(const name of db.objectStoreNames)t.objectStore(name).getAll().onsuccess=e=>out[name]=e.target.result;t.oncomplete=()=>{db.close();resolve(out)}}})`)
 const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(output,name+'.png'),Buffer.from(r.data,'base64'))}
 const idle=()=>waitFor(`document.querySelector('.home-streak .streak-flame')?.dataset.animation==='idle'`)
 const settleToasts=async()=>{for(let i=0;i<30;i++){if(await evaluate(`!!document.querySelector('.achievement-toast')`))await click('.achievement-toast button');await pause(100)}}
 await settleToasts();assert.equal(await evaluate(`!!document.querySelector('.streak-celebration')`),false)
 assert.equal(await evaluate(`document.querySelector('.home-streak strong').textContent`),'1 día')
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 assert.equal(await evaluate(`(async()=>{const master=(await import('/src/assets/images/racha-flame.svg?raw')).default,original=new DOMParser().parseFromString(master,'image/svg+xml'),svg=document.querySelector('.home-streak svg'),paths=[...svg.querySelectorAll('path')];return original.documentElement.getAttribute('viewBox')===svg.getAttribute('viewBox')&&[...original.querySelectorAll('path')].every((p,i)=>['d','transform'].every(a=>p.getAttribute(a)===paths[i].getAttribute(a))&&p.style.fill===paths[i].style.fill&&p.style.opacity===paths[i].style.opacity)&&svg.querySelectorAll('g.streak-flame-layer').length===4&&paths.every(p=>getComputedStyle(p).transform==='none')})()`),true)
 const baseline=await read()
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
 await pause(550)
 const layers=await evaluate(`[...document.querySelectorAll('.home-streak .streak-flame-layer')].map(g=>({id:g.id,layer:g.dataset.flameLayer,name:getComputedStyle(g).animationName,duration:getComputedStyle(g).animationDuration,box:getComputedStyle(g).transformBox,origin:getComputedStyle(g).transformOrigin,matrix:getComputedStyle(g).transform}))`)
 assert.deepEqual(layers.map(g=>g.layer),['outer','middle','inner','core']);assert.equal(new Set(layers.map(g=>g.name)).size,4);assert.equal(new Set(layers.map(g=>g.duration)).size,4)
 assert.ok(layers.every(g=>g.id.endsWith('flame-'+g.layer)&&g.box==='fill-box'&&g.matrix!=='none'))
 const flow=await evaluate(`(()=>{
   const groups=[...document.querySelectorAll('.home-streak .streak-flame-layer')];
   const animations=groups.map(g=>g.getAnimations()[0]);animations.forEach(a=>a.pause());
   const samples=groups.map(()=>[]);
   for(let t=0;t<2100;t+=83){animations.forEach(a=>a.currentTime=t);groups.forEach((g,i)=>{
     const b=g.getBBox(),m=g.getScreenCTM(),base=new DOMPoint(b.x+b.width/2,b.y+b.height).matrixTransform(m),tip=new DOMPoint(b.x+b.width/2,b.y).matrixTransform(m);
     samples[i].push({baseX:base.x,baseY:base.y,tipX:tip.x,tipY:tip.y});
   })}
   animations.forEach(a=>a.play());
   const span=(rows,key)=>Math.max(...rows.map(r=>r[key]))-Math.min(...rows.map(r=>r[key]));
   return samples.map(rows=>({baseX:span(rows,'baseX'),baseY:span(rows,'baseY'),tipX:span(rows,'tipX'),tipY:span(rows,'tipY')}));
 })()`)
 assert.ok(flow.every(layer=>layer.baseX<.1&&layer.baseY<.9),JSON.stringify(flow))
 assert.ok(flow.every(layer=>layer.tipY>2&&layer.tipX>.4),JSON.stringify(flow))
 const embers=await evaluate(`(()=>{const flame=document.querySelector('.home-streak .streak-flame'),sparks=[...flame.querySelectorAll('.streak-glints i')];return sparks.map(s=>{const a=s.getAnimations()[0];if(!a)return{animated:false};a.pause();const duration=Number(a.effect.getTiming().duration),delay=Number(a.effect.getTiming().delay);a.currentTime=duration+delay;const hidden=Number(getComputedStyle(s).opacity);a.currentTime=duration*1.7+delay;const visible=Number(getComputedStyle(s).opacity);a.play();return{animated:true,hidden,visible}})})()`)
 assert.equal(embers.filter(e=>e.animated).length,4)
 assert.ok(embers.filter(e=>e.animated).every(e=>e.hidden===0&&e.visible>0&&e.visible<.6),JSON.stringify(embers))
 for(const width of [320,390,1280]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<500})
  await evaluate(`document.querySelector('.home-streak').scrollIntoView({block:'center',behavior:'instant'})`)
  await click('.home-streak .streak-flame-button');await click('.home-streak .streak-flame-button')
  assert.equal(await state(),'tap')
  assert.equal(await evaluate(`document.querySelectorAll('.streak-flame[data-animation="tap"]').length`),1)
  assert.equal(await evaluate(`document.querySelector('.home-streak .streak-flame').getAnimations({subtree:true}).filter(a=>a.effect.target.classList.contains('streak-flame-layer')).length`),4)
  await pause(600);assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false);await shot('tap-'+width)
  await idle()
 }
 assert.deepEqual(await read(),baseline)
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
 await evaluate(`document.documentElement.dataset.theme='dark';document.querySelector('.home-streak').scrollIntoView({block:'center',behavior:'instant'})`)
 const point=await evaluate(`(()=>{const r=document.querySelector('.home-streak .streak-flame-button').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`)
 await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal(await state(),'tap');await shot('dark-touch');await idle()
 await evaluate(`document.querySelector('.home-streak .streak-flame-button').focus()`)
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await waitFor(`document.querySelector('.home-streak .streak-flame').dataset.animation==='tap'`);await idle()
 assert.deepEqual(await read(),baseline)
 const record=async total=>{
  await click('.home-record-cta');await waitFor(`document.querySelector('.record-dialog')?.dataset.motion==='open'`)
  await evaluate(`(()=>{const e=document.querySelector('#daily-total');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'${total}');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  await click('.record-confirm');await waitFor(`!document.querySelector('.record-dialog')`)
 }
 await record(5);await waitFor(`document.querySelector('.streak-celebration .streak-flame')?.dataset.animation==='celebrate'`)
 assert.equal(await evaluate(`document.querySelectorAll('.streak-celebration').length`),1)
 assert.equal(await evaluate(`document.querySelector('.streak-celebration strong').textContent`),'2 días')
 assert.equal(await evaluate(`document.querySelector('.home-streak .streak-flame-button').disabled`),true)
 await click('.home-streak .streak-flame-button');assert.equal(await state(),'idle')
 await pause(1000);await shot('real-celebration')
 assert.equal(await evaluate(`document.querySelectorAll('.streak-celebration .streak-glints i').length`),6)
 await waitFor(`!document.querySelector('.streak-celebration')`)
 await record(5);await pause(400);assert.equal(await evaluate(`!!document.querySelector('.streak-celebration')`),false)
 await record(10);await pause(400);assert.equal(await evaluate(`!!document.querySelector('.streak-celebration')`),false)
 await record(4);await waitFor(`!!document.querySelector('.streak-celebration')`);await waitFor(`!document.querySelector('.streak-celebration')`)
 await send('Page.navigate',{url:base});await waitFor(`!!document.querySelector('.home-streak')`);await pause(500)
 assert.equal(await state(),'idle');assert.equal(await evaluate(`!!document.querySelector('.streak-celebration')`),false)
 assert.equal(await evaluate(`document.querySelector('.home-streak strong').textContent`),'2 días')
 await settleToasts();await click('.dev-tools-trigger');await waitFor(`!!document.querySelector('.streak-lab')`)
 const beforeLab=await read()
 await evaluate(`[...document.querySelectorAll('.streak-lab>button')].find(b=>b.textContent==='Probar tap').click()`)
 await waitFor(`document.querySelector('.streak-lab-art .streak-flame').dataset.animation==='tap'`);await pause(2100)
 await evaluate(`document.querySelector('.streak-lab>button:last-of-type').click()`)
 await waitFor(`document.querySelector('.streak-celebration .streak-flame')?.dataset.animation==='celebrate'`)
 await shot('lab-celebrate');await pause(500)
 // Rerender the lab's parent: this must not restart its existing event/timer.
 await evaluate(`(()=>{const e=document.querySelector('#streak-preview-days');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'15');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
 await waitFor(`!document.querySelector('.streak-celebration')`)
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 await evaluate(`document.querySelector('.streak-lab>button:last-of-type').click()`);await waitFor(`!!document.querySelector('.streak-celebration')`)
 assert.equal(await evaluate(`[...document.querySelectorAll('.streak-celebration .streak-flame-layer')].every(g=>getComputedStyle(g).animationName==='none'&&getComputedStyle(g).transform==='none')`),true)
 assert.equal(await evaluate(`getComputedStyle(document.querySelector('.streak-celebration .streak-glints')).display`),'none')
 await shot('reduced-celebration');await waitFor(`!document.querySelector('.streak-celebration')`)
 assert.deepEqual(await read(),beforeLab)
 assert.deepEqual(browserErrors,[])
 console.log('PASS: exact official master paths/styles/viewBox, four aligned independent wrappers, gentle idle, repeatable tap on mouse/touch/keyboard, priority/no duplicate animations, real-only celebration, no replay on restore, no tap/lab writes, responsive/dark/reduced motion, timer cleanup and no console errors')
}
