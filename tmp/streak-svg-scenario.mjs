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

export default async function verify({assert,send,evaluate,waitFor,pause,writeFile,join,output,browserErrors}) {
  const hasToast = `!!document.querySelector('.streak-celebration')`
  await pause(800)
  assert.equal(await evaluate(hasToast),false)
  assert.equal(await evaluate(`document.querySelector('.home-streak strong').textContent`),'1 día')
  assert.equal(await evaluate(`document.querySelector('.home-streak').querySelectorAll('p').length`),0)
  const shot = async name => {const r=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(output,name+'.png'),Buffer.from(r.data,'base64'))}
  assert.equal(await evaluate(`(async()=>{const raw=(await import('/src/assets/images/racha-flame.svg?raw')).default;const original=new DOMParser().parseFromString(raw,'image/svg+xml');const rendered=document.querySelector('.home-streak svg');return [...original.querySelectorAll('path')].every((p,i)=>p.getAttribute('d')===rendered.querySelectorAll('path')[i].getAttribute('d')&&p.style.fill===rendered.querySelectorAll('path')[i].style.fill&&p.style.opacity===rendered.querySelectorAll('path')[i].style.opacity)&&original.documentElement.getAttribute('viewBox')===rendered.getAttribute('viewBox')})()`),true)
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
  for(const width of [320,360,390,1280]) {
    await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<500})
    await evaluate(`document.querySelector('.home-streak').scrollIntoView({block:'center'})`)
    await evaluate(`document.querySelector('.streak-flame-button').click();document.querySelector('.streak-flame-button').click()`)
    await pause(800)
    assert.equal(await evaluate(`document.querySelectorAll('.streak-flame--playing').length`),1)
    assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false)
    await shot('widget-'+width)
    await pause(1700)
    assert.equal(await evaluate(`document.querySelectorAll('.streak-flame--playing').length`),0)
    assert.equal(await evaluate(`[...document.querySelectorAll('.home-streak path')].every(p=>getComputedStyle(p).transform==='none')`),true)
  }
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
  await evaluate(`document.querySelector('.home-record-cta').click()`)
  await waitFor(`!!document.querySelector('#daily-total')&&!document.querySelector('.home-content[inert]')`)
  const input = value => evaluate(`(()=>{const e=document.querySelector('#daily-total');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'${value}');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  const confirm = async () => {
    await evaluate(`document.querySelector('.daily-confirm input').click()`)
    await evaluate(`[...document.querySelectorAll('.daily-editor button')].find(e=>e.textContent.includes('CONFIRMAR CONSUMO')).click()`)
  }
  await input(5);await confirm();await waitFor(hasToast)
  assert.equal(await evaluate(`document.querySelector('.streak-celebration strong').textContent`),'2 días')
  for(const width of [320,360,390]) {
    await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true})
    assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false)
  }
  await pause(2800);assert.equal(await evaluate(hasToast),false)
  await evaluate(`[...document.querySelectorAll('.daily-editor button')].find(e=>e.textContent.includes('CONFIRMAR CONSUMO')).click()`)
  await pause(500);assert.equal(await evaluate(hasToast),false)
  await input(10);await confirm();await pause(500);assert.equal(await evaluate(hasToast),false)
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
  await input(4);await confirm();await waitFor(hasToast)
  await pause(1500)
  await shot('celebration-390')
  await pause(2400);assert.equal(await evaluate(hasToast),false)
  await send('Page.reload');await waitFor(`!!document.querySelector('.home-streak')`)
  assert.equal(await evaluate(hasToast),false)
  assert.equal(await evaluate(`document.querySelector('.home-streak strong').textContent`),'2 días')
  await pause(500)
  const dbRead = `new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,tx=db.transaction([...db.objectStoreNames]),out={};for(const name of db.objectStoreNames)tx.objectStore(name).getAll().onsuccess=e=>out[name]=e.target.result;tx.oncomplete=()=>{db.close();resolve(JSON.stringify(out))}}})`
  const before = await evaluate(dbRead)
  await evaluate(`document.querySelector('.dev-tools-trigger').click()`)
  await waitFor(`!!document.querySelector('.streak-lab')`)
  const clickLab = text=>evaluate(`[...document.querySelectorAll('.streak-lab button')].find(b=>b.textContent===${JSON.stringify(text)}).click()`)
  await clickLab('Animar llama');await pause(2500)
  await clickLab('Animar llama');await pause(2500)
  for(const count of [1,15]) {
    await evaluate(`(()=>{const e=document.querySelector('#streak-preview-days');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'${count}');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
    await evaluate(`document.querySelector('.streak-lab > button:last-of-type').click()`)
    await waitFor(hasToast)
    await pause(450)
    const geometry=await evaluate(`(()=>{const r=document.querySelector('.streak-celebration').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:innerWidth,h:innerHeight}})()`)
    assert.ok(Math.abs(geometry.x-geometry.w/2)<2);assert.ok(Math.abs(geometry.y-geometry.h/2)<2)
    assert.equal(await evaluate(`document.querySelector('.streak-celebration strong').textContent.startsWith('${count} ')`),true)
    await pause(1700);await shot('lab-'+count)
    await pause(2300);assert.equal(await evaluate(hasToast),false)
  }
  assert.equal(await evaluate(dbRead),before)
  console.log('PASS: original SVG equality, four finite layer animations, responsive desktop/mobile, repeatable lab, selected days, centered preview, unchanged IndexedDB')
  assert.equal(browserErrors.length,0,JSON.stringify(browserErrors))
  console.log('PASS: increase, unchanged, decrease, reduced motion, mobile overflow, reload; no browser errors')
}
