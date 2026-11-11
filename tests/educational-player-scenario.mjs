export { seed } from './numoneda-education-scenario.mjs'
export default async function({assert,send,evaluate,waitFor,pause,writeFile,join,output,browserErrors}) {
 const gesture=async expression=>{const r=await send('Runtime.evaluate',{expression,userGesture:true,awaitPromise:true,returnByValue:true});assert.equal(r.exceptionDetails,undefined)}
 // Generate a silent, nonclinical technical fixture only in the temporary test output.
 const bytes=await evaluate(`new Promise(resolve=>{const c=document.createElement('canvas');c.width=64;c.height=36;const ctx=c.getContext('2d'),stream=c.captureStream(10),r=new MediaRecorder(stream,{mimeType:'video/webm'}),parts=[];r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};r.onstop=()=>{stream.getTracks().forEach(t=>t.stop());const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(parts,{type:'video/webm'}))};r.start();let count=0;const timer=setInterval(()=>{ctx.fillStyle=count%2?'#7535c5':'#63d8d3';ctx.fillRect(0,0,64,36);if(++count===12){clearInterval(timer);r.stop()}},100)})`)
 const path=join(output,'technical-fixture.webm'),vtt=join(output,'technical-fixture.vtt')
 await writeFile(path,Buffer.from(bytes,'base64'));await writeFile(vtt,'WEBVTT\n\n00:00.000 --> 00:02.000\nPrueba técnica sin contenido clínico.\n')
 await evaluate(`document.querySelector('.achievement-toast button')?.click();document.querySelector('#root').hidden=true;window.playerHost=document.createElement('main');playerHost.style.cssText='max-width:640px;margin:20px auto;padding:16px';document.body.append(playerHost)`)
 const url='/@fs/'+path.replaceAll('\\','/'),captions='/@fs/'+vtt.replaceAll('\\','/')
 await evaluate(`(async()=>{const {mountFixture}=await import('/tests/educational-player-harness.mjs');window.fixtureProps={videoId:'technical-test',title:'Prueba técnica del reproductor',videoUrl:${JSON.stringify(url)},subtitlesUrl:${JSON.stringify(captions)},transcript:'Transcripción técnica de prueba. No es contenido clínico.',availability:'available',reviewed:false,onBack:()=>window.playerRoot.unmount(),onComplete:()=>window.playerCompletions++};window.playerCompletions=0;window.playerRoot=mountFixture(playerHost,fixtureProps);window.renderFixture=patch=>playerRoot.render(patch)})()`)
 await waitFor(`document.querySelector('video')?.readyState>=2`)
 assert.ok(await evaluate(`(()=>{const r=document.querySelector('.educational-video-frame').getBoundingClientRect();return Math.abs(r.width/r.height-16/9)<.05})()`))
 assert.equal(await evaluate(`document.querySelector('video').controls`),true)
 assert.equal(await evaluate(`document.querySelector('video').autoplay`),false)
 assert.equal(await evaluate(`document.querySelectorAll('video track[kind="captions"]').length`),1)
 await evaluate(`document.querySelector('.educational-transcript').open=true;const s=document.querySelector('.educational-rate select');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,'1.5');s.dispatchEvent(new Event('change',{bubbles:true}))`)
 await waitFor(`document.querySelector('video').playbackRate===1.5`)
 await gesture(`document.querySelector('video').volume=.4;document.querySelector('video').play()`)
 await pause(200);assert.equal(await evaluate(`document.querySelector('video').paused`),false)
 await evaluate(`document.querySelector('video').pause();document.querySelector('video').currentTime=.2`)
 assert.equal(await evaluate(`document.querySelector('video').paused`),true)
 assert.equal(await evaluate(`document.querySelector('video').volume`),.4)
 await gesture(`document.querySelector('video').requestFullscreen().catch(()=>{})`)
 if(await evaluate(`Boolean(document.fullscreenElement)`))await evaluate(`document.exitFullscreen()`);else{assert.equal(await evaluate(`document.fullscreenEnabled&&typeof document.querySelector('video').requestFullscreen==='function'`),true);console.log('INFO: native fullscreen API available; fullscreen grant restricted by headless mobile browser')} 
 await gesture(`document.querySelector('video').currentTime=0;document.querySelector('video').play()`)
 await waitFor(`document.querySelector('video').ended`)
 assert.equal(await evaluate(`window.playerCompletions`),0)
 for(const width of [320,390,1280]){await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<500});assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false);const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(output,'player-'+width+'.png'),Buffer.from(shot.data,'base64'))}
 await evaluate(`window.oldVideo=document.querySelector('video');renderFixture({videoUrl:'/missing-technical-fixture.mp4'})`)
 await waitFor(`!!document.querySelector('.educational-player [role="alert"]')`)
 assert.equal(await evaluate(`oldVideo.paused&&oldVideo.getAttribute('src')===null`),true)
 await evaluate(`renderFixture({videoUrl:${JSON.stringify(url)}})`);await waitFor(`document.querySelector('video')?.readyState>=2`)
 await gesture(`(async()=>{window.lastVideo=document.querySelector('video');lastVideo.currentTime=0;await lastVideo.play();playerRoot.unmount()})()`)
 assert.equal(await evaluate(`lastVideo.paused&&lastVideo.getAttribute('src')===null`),true)
 assert.deepEqual(browserErrors,[])
 console.log('PASS: real HTML5 controls, silent technical fixture, play/pause/seek/volume/native-fullscreen-API/speed, WebVTT/transcript, error/retry/source swap, no unreviewed completion, mobile layout, pause/resource cleanup on exit')
}
