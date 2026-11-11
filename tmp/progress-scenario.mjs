import { seed as originalSeed } from './experience-scenario.mjs'

export async function seed({send}) {
  await originalSeed({send:(method,params)=>send(method,params.source?{...params,source:params.source.replace('now.getDate()-1','now.getDate()-6').replace('tx.oncomplete=()=>db.close();', `
    for(const [offset,total,status] of [[2,0,'confirmed'],[3,4,'pending'],[4,3,'confirmed'],[6,5,'confirmed']]) {
      const d=new Date(past);d.setDate(d.getDate()+offset);const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      tx.objectStore('dailyRecords').put({date:key,total,status,closed:status==='confirmed',confirmedAt:status==='confirmed'?now.toISOString():null,updatedAt:now.toISOString(),mode:'daily_total',referenceId:'initial_'+date});
    }
    tx.oncomplete=()=>db.close();`)}:params)})
}

export default async function verify({assert,send,evaluate,waitFor,pause,writeFile,join,output,browserErrors}) {
  const settled=()=>waitFor(`!document.querySelector('.home-content[inert]')`)
  const openChart=async()=>{await evaluate(`window.scrollTo(0,0);document.querySelectorAll('.home-nav-button')[3].focus()`);await pause(100);await evaluate(`document.querySelectorAll('.home-nav-button')[3].click()`);await waitFor(`!!document.querySelector('.progress-page')`);await settled();await waitFor(`!!document.querySelector('.recharts-surface')`)}
  const read=()=>evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,tx=db.transaction([...db.objectStoreNames]),out={};for(const name of db.objectStoreNames)tx.objectStore(name).getAll().onsuccess=e=>out[name]=e.target.result;tx.oncomplete=()=>{db.close();resolve(out)}}})`)
  const snapshot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(output,name+'.png'),Buffer.from(r.data,'base64'))}
  await pause(4100)
  const before=await read()
  await openChart()
  assert.equal(await evaluate(`document.querySelector('.progress-heading h1').textContent`),'Mi progreso')
  assert.equal(await evaluate(`document.querySelectorAll('.progress-bar').length`),3)
  assert.equal(await evaluate(`document.querySelectorAll('.progress-zero').length`),1)
  await evaluate(`document.querySelector('.progress-records').open=true`)
  assert.equal(await evaluate(`document.querySelectorAll('.progress-records tbody tr').length`),7)
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('.progress-records td')].map(e=>e.textContent)`),['9 cigarrillos','Sin registro','0 cigarrillos · Confirmado','Pendiente de confirmación','3 cigarrillos','Sin registro','5 cigarrillos'])
  assert.equal(await evaluate(`document.querySelector('.progress-reference').textContent.includes('10 cigarrillos/día')`),true)
  await evaluate(`document.querySelector('.progress-records').open=false`)
  // Recharts' keyboard accessibility layer and custom tooltip.
  await evaluate(`document.querySelector('.recharts-surface').focus()`)
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39})
  await waitFor(`!!document.querySelector('.progress-tooltip strong')`)
  assert.ok(await evaluate(`!!document.querySelector('.progress-tooltip span').textContent`))
  for(const width of [320,360,390,1280]) {
    await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<500})
    for(const theme of ['light','dark']) {
      await evaluate(`document.documentElement.dataset.theme='${theme}';window.scrollTo(0,0)`)
      await pause(100)
      assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false)
      assert.ok(await evaluate(`document.querySelector('.recharts-surface').getBoundingClientRect().width>150`))
      await snapshot('chart-'+theme+'-'+width)
    }
  }
  await evaluate(`document.querySelectorAll('.progress-period button')[1].click();document.querySelector('.progress-records').open=true`)
  assert.equal(await evaluate(`document.querySelectorAll('.progress-records tbody tr').length`),30)
  await evaluate(`document.querySelectorAll('[role="tab"]')[0].focus()`)
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39})
  assert.equal(await evaluate(`!!document.querySelector('.progress-calendar')`),true)
  assert.equal(await evaluate(`document.querySelectorAll('.recharts-wrapper').length`),0)
  await snapshot('calendar-preparation')
  assert.deepEqual(await read(),before)
  await send('Page.reload');await waitFor(`!!document.querySelector('.home-numo')`);await settled();await openChart()
  assert.equal(await evaluate(`document.querySelectorAll('.progress-bar').length`),3)
  assert.equal(await evaluate(`document.querySelectorAll('.progress-zero').length`),1)
  // Edit today's real daily-total form; the chart must reflect the saved replacement.
  await evaluate(`document.querySelectorAll('.home-nav-button')[0].click()`);await waitFor(`!!document.querySelector('.home-record-cta')`);await settled()
  await evaluate(`document.querySelector('.home-record-cta').click()`);await waitFor(`!!document.querySelector('#daily-total')`);await settled()
  await evaluate(`(()=>{const e=document.querySelector('#daily-total');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'2');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  await evaluate(`document.querySelector('.daily-confirm input').click()`)
  await evaluate(`[...document.querySelectorAll('.daily-editor button')].find(e=>e.textContent.includes('CONFIRMAR CONSUMO')).click()`)
  await waitFor(`document.querySelector('.daily-saved')?.textContent.includes('2 cigarrillos')`)
  await openChart();await evaluate(`document.querySelector('.progress-records').open=true`)
  assert.equal(await evaluate(`document.querySelector('.progress-records tbody tr:last-child td').textContent`),'2 cigarrillos')
  assert.equal((await read()).dailyRecords.at(-1).total,2)
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
  await evaluate(`document.querySelectorAll('.progress-period button')[1].click()`);await pause(750)
  assert.equal(await evaluate(`document.querySelectorAll('.progress-bar').length`),3)
  await send('Page.reload');await waitFor(`!!document.querySelector('.home-numo')`);await settled();await openChart()
  await evaluate(`document.querySelector('.progress-records').open=true`)
  assert.equal(await evaluate(`document.querySelector('.progress-records tbody tr:last-child td').textContent`),'2 cigarrillos')
  // Make all confirmed totals zero in this isolated browser profile.
  await evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const tx=r.result.transaction('dailyRecords','readwrite'),s=tx.objectStore('dailyRecords');s.getAll().onsuccess=e=>{for(const item of e.target.result)if(item.status==='confirmed')s.put({...item,total:0})};tx.oncomplete=()=>{r.result.close();resolve()}}})`)
  await send('Page.reload');await waitFor(`!!document.querySelector('.home-numo')`);await settled();await openChart()
  assert.equal(await evaluate(`document.querySelectorAll('.progress-zero').length`),4)
  assert.equal(await evaluate(`document.querySelectorAll('.progress-bar').length`),0)
  await snapshot('all-zero')
  // Empty state in this isolated test profile only.
  await evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const tx=r.result.transaction('dailyRecords','readwrite');tx.objectStore('dailyRecords').clear();tx.oncomplete=()=>{r.result.close();resolve()}}})`)
  await send('Page.reload');await waitFor(`!!document.querySelector('.home-numo')`);await settled()
  await evaluate(`window.scrollTo(0,0);document.querySelectorAll('.home-nav-button')[3].focus()`);await pause(100);await evaluate(`document.querySelectorAll('.home-nav-button')[3].click()`);await waitFor(`!!document.querySelector('.progress-empty')`);await settled()
  assert.equal(await evaluate(`document.querySelector('.progress-empty p').textContent`),'Cuando registres tu consumo, podrás observar aquí tus avances')
  await snapshot('empty')
  assert.equal(browserErrors.length,0,JSON.stringify(browserErrors))
  console.log('PASS: real IndexedDB records, null gaps, confirmed zero, pending, baseline, 7/30 days, keyboard tooltip/tabs, mobile/desktop light/dark, read-only view, reload, empty state')
}
