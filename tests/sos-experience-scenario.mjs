export { seed } from './achievements-scenario.mjs'
export default async function verify({assert,send,evaluate,waitFor,pause,writeFile,join,output,browserErrors,base}) {
 const click=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`)
 const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(output,name+'.png'),Buffer.from(r.data,'base64'))}
 const settled=()=>waitFor(`!document.querySelector('.home-content[inert]')`)
 const hold=async index=>{
   await evaluate(`document.querySelectorAll('.achievement-open')[${index}].scrollIntoView({block:'center'})`);await pause(60)
   const p=await evaluate(`(()=>{const r=document.querySelectorAll('.achievement-open')[${index}].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
   await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,...p})
   await waitFor(`!!document.querySelector('.achievement-hint.is-visible')`)
   return p
 }
 const release=async p=>{await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,clickCount:1,...p});await waitFor(`!document.querySelector('.achievement-hint')`)}
 await waitFor(`!!document.querySelector('.achievement-toast')`)
 for(let i=0;i<18;i++) {
  const m=await evaluate(`(()=>{const t=document.querySelector('.achievement-toast'),l=document.querySelector('.achievement-celebration-layer'),d=document.documentElement;const before=[d.scrollWidth,d.scrollHeight];l.style.display='none';const after=[d.scrollWidth,d.scrollHeight];l.style.display='';return {before,after,overflow:getComputedStyle(t).overflowY}})()`)
  assert.deepEqual(m.before,m.after);assert.equal(m.overflow,'clip');await pause(140)
 }
 await waitFor(`!document.querySelector('.achievement-toast')`)
 await evaluate(`window.scrollTo(0,300)`);assert.ok(await evaluate(`scrollY>0`));assert.equal(await evaluate(`document.body.style.overflow`),'')
 await click('.home-profile-button');await waitFor(`!!document.querySelector('.profile-drawer[open]')`)
 await evaluate(`[...document.querySelectorAll('.profile-menu-item')].find(e=>e.textContent.includes('MIS LOGROS')).click()`)
 await waitFor(`!!document.querySelector('.achievements-page')`);await settled()
 assert.equal(await evaluate(`document.querySelectorAll('.achievement-card > p,.achievement-detail,.achievement-requirement').length`),0)
 for(const width of [320,360,390,1100]) {
  await send('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:width<500})
  for(const index of [0,1]) {
   const p=await hold(index)
   const bounds=await evaluate(`(()=>{const r=document.querySelector('.achievement-hint').getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,side:document.querySelector('.achievement-hint').dataset.side,w:innerWidth,h:innerHeight}})()`)
   assert.ok(bounds.left>=10 && bounds.right<=bounds.w-10 && bounds.top>=10 && bounds.bottom<=bounds.h-10)
   if(width===1100)assert.equal(bounds.side,index===0?'right':'left')
   assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false)
   await shot(`hint-${width}-${index}`);await release(p)
  }
 }
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9})
 await evaluate(`document.querySelector('.achievement-open').focus()`);await waitFor(`!!document.querySelector('.achievement-hint.is-visible')`)
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await waitFor(`!document.querySelector('.achievement-hint')`)
 // Enter from the collection and exit with Back; preserve the section.
 await click('.home-nav-sos');await waitFor(`!!document.querySelector('.sos-transition')`)
 assert.equal(await evaluate(`document.querySelectorAll('.sos-wave').length`),4)
 await waitFor(`!!document.querySelector('.sos-experience')`)
 assert.equal(await evaluate(`[...document.querySelectorAll('.home-header,.home-bottom-nav,.home-screen')].filter(e=>e.getClientRects().length).length`),0)
 await evaluate(`history.back()`);await waitFor(`!!document.querySelector('.achievements-page')`)
 await settled();assert.equal(await evaluate(`document.body.style.overflow`),'')
 await evaluate(`document.querySelectorAll('.home-nav-button')[0].click()`);await waitFor(`!!document.querySelector('.home-numo')`);await settled()
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
 await evaluate(`scrollTo(0,500)`);await pause(600)
 const origin=await evaluate(`(()=>{const r=document.querySelector('.home-sos-circle').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
 await evaluate(`document.querySelector('.home-nav-sos').click();document.querySelector('.home-nav-sos').click()`)
 await waitFor(`!!document.querySelector('.sos-transition')`)
 const actual=await evaluate(`({x:parseFloat(document.querySelector('.sos-transition').style.getPropertyValue('--sos-x')),y:parseFloat(document.querySelector('.sos-transition').style.getPropertyValue('--sos-y'))})`)
 assert.ok(Math.abs(actual.x-origin.x)<1 && Math.abs(actual.y-origin.y)<1)
 assert.equal(await evaluate(`document.querySelectorAll('.sos-transition').length`),1)
 await pause(180);await shot('sos-waves')
 await waitFor(`document.querySelector('.sos-phrase')?.textContent==='Prueba 1'`)
 // Real-time complete sequence. Unit tests separately verify exact timestamps and cancellation.
 for(let index=1;index<=4;index++) {
  const expected='Prueba '+index
  for(let tries=0;tries<120;tries++) {if(await evaluate(`document.querySelector('.sos-phrase')?.textContent===${JSON.stringify(expected)}`))break;await pause(100)}
  assert.equal(await evaluate(`document.querySelector('.sos-phrase')?.textContent`),expected)
  assert.equal(await evaluate(`document.querySelectorAll('.sos-phrase').length`),1)
  if(index===1){await pause(2400);await shot('sos-phrase')}
 }
 for(let tries=0;tries<100;tries++) {if(await evaluate(`!!document.querySelector('.sos-breathing')`))break;await pause(100)}
 assert.equal(await evaluate(`document.querySelector('.sos-breathing h1').textContent`),'Toma aire')
 await shot('sos-breathing-light');await evaluate(`document.documentElement.dataset.theme='dark'`);await shot('sos-breathing-dark')
 for(let cycle=1;cycle<=3;cycle++) {
  for(const [phase,text] of [['inhale','Toma aire'],['pause','Pausa suave'],['exhale','Exhala suavemente']]) {
   for(let tries=0;tries<80;tries++) {if(await evaluate(`document.querySelector('.sos-lungs--${phase}') && document.querySelector('.sos-cycle').textContent==='Ciclo ${cycle} de 3'`))break;await pause(100)}
   assert.equal(await evaluate(`document.querySelector('.sos-breathing h1').textContent`),text)
   assert.equal(await evaluate(`getComputedStyle(document.querySelector('.sos-lungs')).animationDuration`),phase==='pause'?'0s':phase==='inhale'?'4s':'6s')
  }
 }
 for(let tries=0;tries<80;tries++){if(await evaluate(`!!document.querySelector('.sos-completed')`))break;await pause(100)}
 assert.equal(await evaluate(`document.querySelector('.sos-completed h1').textContent`),'Has terminado este momento de calma')
 await shot('sos-completed');await evaluate(`[...document.querySelectorAll('.sos-completed button')].find(e=>e.textContent==='Volver a SINUMO').click()`);await waitFor(`!!document.querySelector('.home-screen')`);await pause(100)
 assert.equal(await evaluate(`document.body.style.overflow`),'');assert.equal(await evaluate(`!!document.querySelector('.sos-experience')`),false)
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 await click('.home-nav-sos');await waitFor(`!!document.querySelector('.sos-phrase')`)
 assert.equal(await evaluate(`getComputedStyle(document.querySelector('.sos-phrase')).animationName`),'none')
 await click('.sos-close');await waitFor(`!!document.querySelector('.home-screen')`)
 assert.deepEqual(browserErrors,[])
 await writeFile(join(output,'verification.json'),JSON.stringify({passed:true,browserErrors},null,2))
 console.log('SOS and achievement interaction browser verification passed')
}
