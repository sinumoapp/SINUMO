export {seed} from './experience-scenario.mjs'
export default async function({assert,send,evaluate,waitFor,pause,writeFile,join,output}) {
 await evaluate(`localStorage.setItem('sinumo.motives-garden.v1',JSON.stringify({version:2,plants:Array.from({length:9},(_,i)=>({id:'stage-'+i,position:i,stage:i%5,variant:i%4,text:i%2?'Quiero estar presente para las personas que quiero y disfrutar de cada momento compartido con calma y libertad. '.repeat(2).slice(0,240):'Cuidar de mi bienestar',createdAt:new Date().toISOString(),lastWateredAt:null,species:'sinumo-flower'}))}))`)
 const saved=await evaluate(`localStorage.getItem('sinumo.motives-garden.v1')`)
 await evaluate(`document.querySelector('.home-profile-button').click()`)
 await waitFor(`!!document.querySelector('.profile-drawer[open]')`)
 await evaluate(`[...document.querySelectorAll('.profile-menu-item')].find(e=>e.textContent.includes('MIS OBJETIVOS')).click()`)
 await waitFor(`document.querySelectorAll('.pixel-motive').length===9`)
 for(const width of [320,390,1280]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<500})
  for(const left of [0,380,960]){
   await evaluate(`document.querySelector('.pixel-viewport').scrollTo({left:${left},behavior:'instant'})`);await pause(80)
   const metrics=await evaluate(`(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};return [...document.querySelectorAll('.pixel-motive')].map(e=>({bubble:rect(e.querySelector('.pixel-motive-bubble')),art:rect(e.querySelector('.pixel-flower-art')),caption:rect(e.querySelector('.pixel-motive-caption'))}))})()`)
   for(let i=0;i<metrics.length;i++){
    assert.equal(metrics[i].art.width,128);assert.equal(metrics[i].art.height,176)
    assert.ok(metrics[i].bubble.top>=0)
    if(i)assert.ok(metrics[i].bubble.left-metrics[i-1].bubble.right>=30)
   }
   const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(output,`stages-${width}-${left}.png`),Buffer.from(shot.data,'base64'))
  }
 }
 assert.equal(await evaluate(`localStorage.getItem('sinumo.motives-garden.v1')`),saved)
 console.log('PASS: nine consecutive motives, five stages, four palettes, long text, 320/390/1280px, bubble gaps >=30px, 33% larger sprites, saved data unchanged')
}
