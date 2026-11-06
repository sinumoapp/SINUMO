import tracking from './home-scenario.mjs'

export default async function verify(args) {
  await tracking(args)
  const { assert, evaluate, send, waitFor, pause, writeFile, join, output, base, browserErrors } = args
  const settled=()=>waitFor(`!document.querySelector('[inert]')`)
  const click=(selector,text)=>evaluate(`[...document.querySelectorAll(${JSON.stringify(selector)})].find(e=>e.textContent.trim()===${JSON.stringify(text)}).click()`)
  const stored=()=>evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,names=['profile','clinical','dailyRecords','onboarding'],tx=db.transaction(names),data={};for(const name of names)tx.objectStore(name).getAll().onsuccess=e=>data[name]=e.target.result;tx.oncomplete=()=>{db.close();resolve(data)}}})`)
  const shot=async name=>{await pause(80);const r=await send('Page.captureScreenshot',{format:'png'});await writeFile(join(output,`${name}.png`),Buffer.from(r.data,'base64'))}
  const profile=async()=>{
    await evaluate(`document.querySelector('.home-profile-button').click()`)
    await waitFor(`!!document.querySelector('.profile-drawer[open]')`)
    await evaluate(`document.querySelector('.profile-drawer-heading').click()`)
    await waitFor(`!!document.querySelector('#profile-nickname')&&!document.querySelector('[inert]')`)
  }
  const openGallery=async()=>{await evaluate(`document.querySelector('.profile-avatar-link').click()`);await waitFor(`!!document.querySelector('.avatar-dialog[open]')`)}
  const before=await stored()
  assert.equal(before.profile[0].value.avatarId,'avatar_02')
  await waitFor(`document.querySelector('.home-profile-button img')?.complete&&document.querySelector('.home-profile-button img')?.naturalWidth===1254`)
  await profile();await openGallery()
  await waitFor(`[...document.querySelectorAll('.avatar-gallery img')].length===9&&[...document.querySelectorAll('.avatar-gallery img')].every(i=>i.complete&&i.naturalWidth===1254)`)
  assert.equal(await evaluate(`document.querySelector('input[name="profile-avatar"]:checked').value`),'avatar_02')
  const crop=await evaluate(`(()=>{
    return [...document.querySelectorAll('.avatar-gallery .profile-avatar')].map(frame=>{
      const image=frame.querySelector('img'),css=getComputedStyle(frame),canvas=document.createElement('canvas');canvas.width=canvas.height=200;
      const c=canvas.getContext('2d'),scale=Number(css.getPropertyValue('--avatar-image-scale')),x=parseFloat(css.getPropertyValue('--avatar-image-x'))/100,y=parseFloat(css.getPropertyValue('--avatar-image-y'))/100;
      c.drawImage(image,100-scale*100+200*x,100-scale*100+200*y,200*scale,200*scale);
      let white=0;for(let i=0;i<72;i++){const angle=i*Math.PI/36,p=c.getImageData(Math.round(100+97*Math.cos(angle)),Math.round(100+97*Math.sin(angle)),1,1).data;if(p[0]>245&&p[1]>245&&p[2]>245)white++}
      return {id:frame.dataset.avatarId,white,fit:getComputedStyle(image).objectFit,ratio:frame.getBoundingClientRect().width/frame.getBoundingClientRect().height,overflow:css.overflow}
    })
  })()`)
  console.log('Encuadre:',crop)
  assert.ok(crop.every(item=>item.white===0&&item.fit==='cover'&&Math.abs(item.ratio-1)<.01&&item.overflow==='hidden'))
  for(const width of [320,360,390]) {
    await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true})
    assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false)
    const sizes=await evaluate(`[...document.querySelectorAll('.avatar-gallery .profile-avatar')].map(e=>e.getBoundingClientRect().width)`)
    console.log('Galería',width,sizes)
    assert.ok(sizes.every(size=>size>=71&&size<=89))
    await shot(`gallery-${width}`)
  }
  await evaluate(`document.querySelector('input[name="profile-avatar"][value="avatar_09"]').click()`)
  assert.equal(await evaluate(`document.querySelectorAll('input[name="profile-avatar"]:checked').length`),1)
  assert.equal(await evaluate(`document.querySelector('.avatar-option:has(input:checked) .avatar-check').textContent`),'✓')
  await click('.avatar-dialog button','ELEGIR AVATAR')
  await waitFor(`document.querySelector('.profile-avatar-trigger .profile-avatar')?.dataset.avatarId==='avatar_09'`)
  await waitFor(`document.querySelector('.storage-notice')?.textContent.includes('Guardado')`)
  await shot('profile-390')
  await openGallery()
  assert.equal(await evaluate(`document.querySelector('input[name="profile-avatar"]:checked').value`),'avatar_09')
  await evaluate(`document.querySelector('input[name="profile-avatar"][value="avatar_01"]').click()`)
  await click('.avatar-dialog button','Cancelar')
  assert.equal(await evaluate(`document.querySelector('.profile-avatar-trigger .profile-avatar').dataset.avatarId`),'avatar_09')
  await click('.personalization-form > button','VOLVER A INICIO');await settled()
  assert.equal(await evaluate(`document.querySelector('.home-profile-button .profile-avatar').dataset.avatarId`),'avatar_09')
  assert.equal(await evaluate(`document.querySelector('.home-profile-button .profile-avatar').getBoundingClientRect().width`),44)
  await evaluate(`document.querySelector('.home-profile-button').click()`);await waitFor(`!!document.querySelector('.profile-drawer[open]')`)
  assert.equal(await evaluate(`document.querySelector('.profile-drawer-heading .profile-avatar').dataset.avatarId`),'avatar_09')
  await shot('drawer-390')
  await evaluate(`document.querySelector('.profile-drawer-close').click()`);await waitFor(`!document.querySelector('.profile-drawer')`)
  await send('Page.navigate',{url:'about:blank'});await send('Page.navigate',{url:base})
  await waitFor(`document.querySelector('.home-profile-button .profile-avatar')?.dataset.avatarId==='avatar_09'`)
  await waitFor(`document.querySelector('.home-profile-button img')?.complete&&document.querySelector('.home-profile-button img')?.naturalWidth===1254`)
  const after=await stored()
  assert.equal(after.profile[0].value.avatarId,'avatar_09')
  assert.deepEqual(Object.keys(after.profile[0].value).sort(),['avatarId','gender','nickname'])
  for(const key of ['clinical','dailyRecords','onboarding'])assert.deepEqual(after[key],before[key])
  assert.deepEqual(browserErrors,[])
  await writeFile(join(output,'avatar-verification.json'),JSON.stringify({status:'PASS',images:9,crop,widths:[320,360,390],savedAvatar:after.profile[0].value.avatarId,consoleErrors:browserErrors},null,2))
  console.log('PASS: nueve PNG cargados, encuadre sin bordes blancos, galería 3 columnas responsive, cancelación, ID persistido, perfil/Home/menú y recarga; datos clínicos intactos.')
}
