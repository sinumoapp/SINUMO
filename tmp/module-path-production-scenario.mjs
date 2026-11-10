export { seed } from './experience-scenario.mjs'
export default async function verify({assert,send,evaluate,waitFor,pause}) {
 await pause(700)
 await evaluate(`localStorage.setItem('sinumo:dev:modules:v1',JSON.stringify({enabled:true,completed:['medical','psychological','respiratory'],pending:'medical'}))`)
 await evaluate(`document.querySelector('.home-nav-button:nth-child(5)').click()`)
 await waitFor(`!!document.querySelector('.modules-page')`)
 assert.equal(await evaluate(`document.querySelectorAll('.module-button').length`),9)
 assert.equal(await evaluate(`document.querySelectorAll('.module-button:disabled').length`),8)
 assert.equal(await evaluate(`!!document.querySelector('.dev-tools-trigger')`),false)
 assert.equal(await evaluate(`!!document.querySelector('.module-lab-controls')`),false)
 await evaluate(`document.querySelector('.module-button').click()`)
 assert.equal(await evaluate(`!!document.querySelector('.modules-preview')`),false)
 await evaluate(`document.querySelector('.module-action-slot button').click()`)
 await waitFor(`!!document.querySelector('.modules-preview')`)
 assert.equal(await evaluate(`!!document.querySelector('.modules-preview .module-start')`),false)
 assert.equal(await evaluate(`!!document.querySelector('.module-reward')`),false)
 console.log(JSON.stringify({production:'PASS',devControlsAbsent:true,devStorageIgnored:true}))
}
