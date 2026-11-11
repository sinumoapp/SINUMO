import { seed as seedProfile } from './numoneda-education-scenario.mjs'
export async function seed(context) {
  await seedProfile(context)
  if (process.env.SINUMO_PREVIEW_URL) await context.send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('sinumo:dev:modules:v1', JSON.stringify({enabled:true,completed:['medical','precontemplation-activity-1','precontemplation-activity-2','psychological'],pending:null}))` })
}
export default async function({ assert, send, evaluate, waitFor, pause, browserErrors, production, writeFile, join, output }) {
  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`)
  const settled = () => waitFor(`!document.querySelector('.home-content[inert]')`)
  const read = () => evaluate(`new Promise(resolve=>{const r=indexedDB.open('sinumo-local');r.onsuccess=()=>{const db=r.result,t=db.transaction([...db.objectStoreNames]),out={};for(const n of db.objectStoreNames)t.objectStore(n).getAll().onsuccess=e=>out[n]=e.target.result;t.oncomplete=()=>{db.close();resolve(out)}}})`)
  const state = expression => evaluate(`import('/src/state/moduleSimulation.js').then(m=>${expression})`)
  await pause(700)
  await evaluate(`document.querySelector('.achievement-toast button')?.click()`)
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  const before = await read()
  if (!production) await state(`m.updateModuleSimulation('reset')`)
  const ids = ['medical', 'precontemplation-activity-1', 'precontemplation-activity-2', 'psychological', 'precontemplation-activity-3', 'precontemplation-activity-4', 'respiratory', 'precontemplation-activity-5', 'precontemplation-activity-6']
  const nativeWidget = async () => {
    await evaluate(`document.querySelector('.home-next-module').scrollIntoView({block:'center',behavior:'instant'})`)
    await pause(120)
    const p = await evaluate(`(()=>{const e=document.querySelector('.home-next-module'),r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`)
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] })
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const check = async (id, status) => {
    await waitFor(`document.querySelector('.home-next-module')?.dataset.nextModuleId===${JSON.stringify(id)}`)
    assert.equal(await evaluate(`document.querySelector('.home-next-module').dataset.moduleStatus`), status)
    const icon = await evaluate(`document.querySelector('.home-module-icon svg').outerHTML`)
    await nativeWidget(); await waitFor(`!!document.querySelector('.modules-map')`); await settled(); await pause(250)
    const row = `[data-node-id="${id}"]`
    assert.ok(await evaluate(`document.querySelector(${JSON.stringify(row)}).classList.contains('module-node--${status}')`))
    assert.equal(await evaluate(`document.querySelector(${JSON.stringify(row + ' .module-coin > svg')}).outerHTML`), icon)
    assert.ok(await evaluate(`document.querySelector(${JSON.stringify(row + ' .module-button')}).classList.contains('module-selected')`))
    assert.equal(await evaluate(`!!document.querySelector(${JSON.stringify(row + ' .module-start')})`), status === 'available')
    assert.equal(await evaluate(`document.querySelector(${JSON.stringify(row + ' .module-button')}).disabled`), status === 'locked')
    await waitFor(`(()=>{const r=document.querySelector(${JSON.stringify(row + ' .module-button')}).getBoundingClientRect();return r.top>=0&&r.bottom<innerHeight-75})()`)
    assert.equal(await evaluate(`!!document.querySelector('.educational-player,.modules-preview')`), false)
    return row
  }
  if (production) {
    assert.equal(await evaluate(`!!document.querySelector('.home-module-simulation')`), false)
    await check('medical', 'available')
  } else {
    for (let count = 0; count < 9; count++) {
      if (count === 3) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
      if (count === 4) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
      const target = count === 0 ? 'medical' : count <= 3 ? 'psychological' : count <= 6 ? 'respiratory' : null
      if (target) await check(target, [0, 3, 6].includes(count) ? 'available' : 'locked')
      else {
        assert.equal(await evaluate(`document.querySelector('.home-next-module').dataset.nextModuleId`), '')
        assert.equal(await evaluate(`document.querySelector('.home-next-module').dataset.moduleStatus`), 'completed')
        await click('.home-next-module'); await waitFor(`!!document.querySelector('.modules-map')`); await settled()
      }
      const row = `[data-node-id="${ids[count]}"]`
      await click(row + ' .module-button'); await click(row + ' .module-start')
      await waitFor(`!!document.querySelector('[data-dev-complete]')`); await click('[data-dev-complete]')
      await waitFor(`!!document.querySelector('.module-reward[open]')`); await click('.module-reward button'); await pause(count === 3 ? 2200 : 150)
      await click('.modules-page > .modules-back'); await waitFor(`!!document.querySelector('.home-next-module')`); await settled()
      assert.ok(await evaluate(`!!document.querySelector('.home-module-simulation')`))
    }
    // Interrupted final celebration must not cause the Home shortcut to open
    // content automatically, including when there is no next main module.
    await state(`(()=>{m.updateModuleSimulation('reset');for(const id of ${JSON.stringify(ids)}){m.updateModuleSimulation('complete',id);if(id!==${JSON.stringify(ids.at(-1))})m.updateModuleSimulation('ack')}})()`)
    await click('.home-next-module'); await waitFor(`!!document.querySelector('.modules-map')`); await settled()
    assert.equal(await evaluate(`!!document.querySelector('.module-reward,.educational-player,.modules-preview')`), false)
    await click('.modules-page > .modules-back'); await settled()
    await state(`m.updateModuleSimulation('enable', false)`)
    await waitFor(`document.querySelector('.home-next-module')?.dataset.nextModuleId==='medical'`)
    assert.equal(await evaluate(`!!document.querySelector('.home-module-simulation')`), false)
    await check('medical', 'available')
    await click('.modules-page > .modules-back'); await settled()
    await state(`m.updateModuleSimulation('enable', true)`)
    await waitFor(`document.querySelector('.home-next-module')?.dataset.nextModuleId===''`)
    await evaluate(`document.documentElement.dataset.theme='dark'`)
    await evaluate(`document.querySelector('.home-next-module').scrollIntoView({block:'center',behavior:'instant'})`)
    const shot = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(join(output, 'home-next-module-dark.png'), Buffer.from(shot.data, 'base64'))
    assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth`))
  }
  assert.deepEqual(await read(), before, 'No real user data changes from simulation/navigation')
  assert.deepEqual(browserErrors, [])
  console.log('PASS: shared module target/status/icon, real touch navigation, visible selection, locked gating, all 9 simulated completions update Home without reload, final state, real/simulation isolation, mobile/dark, console clean')
}
