import { seed as seedPrevious } from './experience-scenario.mjs'

export async function seed({send}) {
  await seedPrevious({send:(method,params)=>send(method,params.source?{...params,source:params.source.replace("indexedDB.open('sinumo-local',1)","indexedDB.open('sinumo-local',2)")}:params)})
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
    window.themeTrace=[];new MutationObserver(records=>{for(const record of records)if(record.attributeName==='data-theme')window.themeTrace.push(document.documentElement.dataset.theme)}).observe(document,{attributes:true,subtree:true});
    document.addEventListener('DOMContentLoaded',()=>window.domReadyTheme=document.documentElement.dataset.theme);
    window.themeTimers=[];window.themeIntervals=[];const schedule=window.setTimeout,cancel=window.clearTimeout,interval=window.setInterval;
    window.setTimeout=(fn,ms,...args)=>{const id=schedule(fn,ms,...args);if(ms>1000&&ms<=86400000)window.themeTimers.push({id,ms});return id};
    window.clearTimeout=id=>{const item=window.themeTimers.find(t=>t.id===id);if(item)item.cancelled=true;return cancel(id)};
    window.setInterval=(fn,ms,...args)=>{window.themeIntervals.push(ms);return interval(fn,ms,...args)};
  })()`})
}

export default async function verify({assert,send,evaluate,waitFor,pause,writeFile,join,output,browserErrors,base}) {
  const settled=()=>waitFor(`!document.querySelector('.home-content[inert]')`)
  const read=()=>evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,names=[...db.objectStoreNames],tx=db.transaction(names),out={version:db.version};for(const name of names)tx.objectStore(name).getAll().onsuccess=e=>out[name]=e.target.result;tx.oncomplete=()=>{db.close();resolve(out)}}})`)
  const drawer=async()=>{await settled();await evaluate(`document.querySelector('.home-profile-button').click()`);await waitFor(`!!document.querySelector('.profile-drawer[open]')`)}
  const menu=async label=>{await drawer();await evaluate(`[...document.querySelectorAll('.profile-menu-item')].find(e=>e.textContent.startsWith(${JSON.stringify(label)})).click()`);await waitFor(`!document.querySelector('.profile-drawer')`);await settled()}
  const nav=async index=>{await evaluate(`document.querySelectorAll('.home-nav-button')[${index}].click()`);await settled()}
  const select=async theme=>{await evaluate(`document.querySelector('input[name="theme"][value="${theme}"]').click()`)}
  const save=async()=>{await evaluate(`document.querySelector('.settings-appearance button[type="submit"]').click()`);await waitFor(`document.querySelector('.settings-status')?.textContent.includes('guardada')`)}
  const snapshot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(output,`${name}.png`),Buffer.from(r.data,'base64'))}
  const changeTime=(index,value)=>evaluate(`(()=>{const e=document.querySelectorAll('.settings-schedule input')[${index}];Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'${value}');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  await waitFor(`document.querySelector('.storage-notice')?.textContent.includes('Guardado')`)
  const before=await read();assert.equal(before.version,3);assert.deepEqual(before.preferences,[]);assert.equal(before.dailyRecords[0].extension,'preservar')
  await menu('CONFIGURACIÓN');await waitFor(`!!document.querySelector('.settings-page')`)
  assert.equal(await evaluate(`document.querySelectorAll('input[name="theme"]').length`),4)
  await select('dark');assert.equal(await evaluate(`document.documentElement.dataset.theme`),'light')
  await save();await waitFor(`document.documentElement.dataset.theme==='dark'`)
  assert.equal((await read()).preferences[0].value.theme,'dark')
  for(const width of [320,360,390]) {
    await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});await evaluate(`scrollTo(0,0)`);await pause(50)
    assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false);await snapshot(`settings-dark-${width}`)
  }
  await nav(0);await waitFor(`!!document.querySelector('.home-numo')`)
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.home-card')).backgroundColor`),'rgba(0, 0, 0, 0)') // gradient widgets keep a theme surface
  await pause(800);await snapshot('home-dark-390')
  assert.equal(await evaluate(`[...document.querySelectorAll('img')].every(e=>getComputedStyle(e).filter==='none')`),true)
  await drawer();await snapshot('drawer-dark-390')
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('.profile-menu-item')].map(e=>e.children[1].textContent.trim())`),['MIS LOGROS','MIS OBJETIVOS','NUMOPRÓXIMAMENTE','CALENDARIO','SINUMO FácilUna experiencia más sencilla y guiada','CONFIGURACIÓN'])
  await evaluate(`document.querySelector('.profile-menu-item--featured').click()`);await waitFor(`!!document.querySelector('.easy-home-placeholder')`);await settled()
  assert.equal(await evaluate(`document.querySelector('.easy-home-placeholder h1').textContent`),'SINUMO FÁCIL')
  await evaluate(`document.querySelector('.easy-home-placeholder button').click()`);await waitFor(`!!document.querySelector('.home-numo')`);await settled()
  await evaluate(`document.querySelector('.home-numo').click()`);await waitFor(`!!document.querySelector('.advice-detail')`);await settled();await snapshot('advice-dark-390')
  await nav(4);await waitFor(`!!document.querySelector('.modules-page')`);await snapshot('modules-dark-390')
  await menu('CALENDARIO');await waitFor(`!!document.querySelector('.activities-month')`);await snapshot('calendar-dark-390')
  await nav(0);await waitFor(`!!document.querySelector('.home-numo')`);await evaluate(`document.querySelector('.home-record-cta').click()`);await waitFor(`!!document.querySelector('.daily-editor')`);await settled()
  await evaluate(`document.querySelector('.emotion-field-trigger').click()`);await waitFor(`document.querySelector('.emotion-dialog')?.dataset.motion==='open'`)
  await evaluate(`document.querySelector('.emotion-option:nth-child(4)').click()`);await pause(50);await snapshot('emotions-dark-390')
  assert.equal(await evaluate(`document.querySelectorAll('.emotion-option').length`),8)
  await evaluate(`document.querySelector('.emotion-cancel').click()`);await waitFor(`!document.querySelector('.emotion-dialog')`)
  await menu('CONFIGURACIÓN');await select('schedule');await changeTime(0,'20:00');await changeTime(1,'20:00')
  assert.equal(await evaluate(`document.querySelector('.settings-appearance button[type="submit"]').disabled`),true)
  await changeTime(1,'07:00');await save();assert.equal((await read()).preferences[0].value.theme,'schedule')
  assert.ok(await evaluate(`window.themeTimers.at(-1).ms>0&&window.themeTimers.at(-1).ms<=86400000`))
  assert.equal(await evaluate(`window.themeIntervals.includes(1000)`),false)
  await evaluate(`window.dispatchEvent(new Event('focus'))`)
  assert.equal(await evaluate(`window.themeTimers.filter(t=>!t.cancelled).length`),1)
  await select('system');await save()
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'},{name:'prefers-reduced-motion',value:'no-preference'}]})
  await nav(0);await waitFor(`!!document.querySelector('.home-widget-entry')`);await pause(1100)
  await evaluate(`window.savedWidgets=[...document.querySelectorAll('.home-widget-entry')];window.themeWidgetRestarts=0;document.addEventListener('animationstart',e=>{if(e.animationName==='home-widget-pop')window.themeWidgetRestarts++});void 0`)
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'},{name:'prefers-reduced-motion',value:'no-preference'}]});await waitFor(`document.documentElement.dataset.theme==='dark'`)
  assert.equal(await evaluate(`window.savedWidgets.every((e,i)=>e===document.querySelectorAll('.home-widget-entry')[i])&&window.themeWidgetRestarts===0`),true)
  await menu('CONFIGURACIÓN')
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'},{name:'prefers-reduced-motion',value:'reduce'}]});await waitFor(`document.documentElement.dataset.theme==='dark'`)
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'},{name:'prefers-reduced-motion',value:'reduce'}]});await waitFor(`document.documentElement.dataset.theme==='light'`)
  await select('light');await save();await snapshot('settings-light-390')
  // Un fallo de guardado conserva la apariencia anterior y ofrece reintentar.
  await evaluate(`window.realPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==='preferences')throw new DOMException('Fallo simulado','QuotaExceededError');return window.realPut.apply(this,args)};void 0`)
  await select('dark');await evaluate(`document.querySelector('.settings-appearance button[type="submit"]').click()`);await waitFor(`!!document.querySelector('.settings-page [role="alert"]')`)
  assert.equal(await evaluate(`document.documentElement.dataset.theme`),'light');assert.equal((await read()).preferences[0].value.theme,'light')
  await evaluate(`IDBObjectStore.prototype.put=window.realPut;void 0`);await save();await waitFor(`document.documentElement.dataset.theme==='dark'`)
  await evaluate(`document.querySelector('.settings-sound-toggle input').click();(()=>{const e=document.querySelector('#sinumo-volume');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'32');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  assert.equal(await evaluate(`document.querySelector('.settings-volume output').textContent`),'32%')
  assert.equal(await evaluate(`document.querySelectorAll('.settings-voices input:disabled').length`),4)
  await evaluate(`document.querySelector('.settings-sound button[type="submit"]').click()`);await waitFor(`document.querySelector('.settings-status').textContent.includes('guardadas')`)
  assert.equal((await read()).preferences[0].value.volume,32);assert.equal((await read()).preferences[0].value.soundEnabled,true)
  const themeCache=await evaluate(`JSON.parse(localStorage.getItem('sinumo.theme-cache.v1'))`)
  assert.deepEqual(Object.keys(themeCache).sort(),['darkEnd','darkStart','theme','version'])
  await evaluate(`document.querySelector('.settings-sound').scrollIntoView({block:'start'})`);await snapshot('sound-dark-390')
  await send('Page.navigate',{url:'about:blank'});await send('Page.navigate',{url:base});await waitFor(`!!document.querySelector('.home-numo')&&document.documentElement.dataset.theme==='dark'`)
  assert.equal(await evaluate(`window.domReadyTheme`),'dark')
  assert.equal(await evaluate(`window.themeTrace.every(t=>t==='dark')`),true)
  await menu('CONFIGURACIÓN');assert.equal(await evaluate(`document.querySelector('#sinumo-volume').value`),'32');assert.equal(await evaluate(`document.querySelector('.settings-sound-toggle input').checked`),true)
  await menu('MIS LOGROS');await waitFor(`document.querySelector('.home-content h1')?.textContent==='MIS LOGROS'`)
  await drawer();await evaluate(`document.querySelector('.profile-drawer-heading').click()`);await waitFor(`!!document.querySelector('.personalization-page')`);await settled()
  await evaluate(`document.querySelector('.profile-avatar-trigger').click()`);await waitFor(`document.querySelector('.avatar-dialog')?.dataset.motion==='open'`)
  await waitFor(`[...document.querySelectorAll('.avatar-gallery img')].length===9&&[...document.querySelectorAll('.avatar-gallery img')].every(e=>e.complete&&e.naturalWidth>0)`);await snapshot('avatars-dark-390')
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.dialog-motion-float')).backgroundColor`),'rgb(48, 34, 63)')
  await evaluate(`document.querySelector('.avatar-dialog-close').click()`);await waitFor(`!document.querySelector('.avatar-dialog')`)
  if(await evaluate(`!!document.querySelector('.dev-tools-trigger')`)) {
    for(const page of ['fagerstrom','richmond','consumption']) {
      await evaluate(`document.querySelector('.dev-tools-trigger').click()`);await waitFor(`!!document.querySelector('.dev-dialog[open]')`)
      await evaluate(`(()=>{const e=document.querySelector('#dev-page');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,'${page}');e.dispatchEvent(new Event('change',{bubbles:true}))})()`)
      await evaluate(`[...document.querySelectorAll('.dev-dialog button')].find(e=>e.textContent==='PREVISUALIZAR PANTALLA').click()`)
      await waitFor(`!!document.querySelector('.onboarding-content h1')`);await pause(100);await evaluate(`scrollTo(0,0)`);await snapshot(`${page}-dark-390`)
      if(page==='consumption') {
        await evaluate(`document.querySelectorAll('input[name="stopped"]')[0]?.click()`)
      }
    }
    await evaluate(`document.querySelector('.dev-preview-banner button').click()`)
  }
  const after=await read();for(const key of Object.keys(before).filter(key=>key!=='preferences'))assert.deepEqual(after[key],before[key],key)
  assert.deepEqual(browserErrors,[])
  const result={status:'PASS',migration:'2→3',modes:4,widths:[320,360,390],preferencePersists:true,soundPersists:true,earlyTheme:'dark',scheduledTimers:1,noSecondPolling:true,otherDataUnchanged:true,consoleErrors:browserErrors}
  await writeFile(join(output,'result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result))
}
