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
  const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(output,'celebration-390.png'),Buffer.from(shot.data,'base64'))
  await pause(1800);assert.equal(await evaluate(hasToast),false)
  await send('Page.reload');await waitFor(`!!document.querySelector('.home-streak')`)
  assert.equal(await evaluate(hasToast),false)
  assert.equal(await evaluate(`document.querySelector('.home-streak strong').textContent`),'2 días')
  assert.equal(browserErrors.length,0,JSON.stringify(browserErrors))
  console.log('PASS: increase, unchanged, decrease, reduced motion, mobile overflow, reload; no browser errors')
}
