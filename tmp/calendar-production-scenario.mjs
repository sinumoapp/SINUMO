export { seed } from './calendar-lab-scenario.mjs'
export default async function verify({assert,send,evaluate,waitFor,pause,base,browserErrors}) {
 const open=async()=>{await waitFor(`!!document.querySelector('.home-numo')&&!document.querySelector('.home-content[inert]')`);await evaluate(`window.scrollTo(0,0);document.querySelectorAll('.home-nav-button')[3].focus()`);await pause(60);await evaluate(`document.querySelectorAll('.home-nav-button')[3].click()`);await waitFor(`!!document.querySelector('.progress-page')`);await evaluate(`document.querySelectorAll('.progress-tabs button')[1].click()`);await waitFor(`!!document.querySelector('.consumption-calendar')`)}
 await open()
 assert.equal(await evaluate(`!!document.querySelector('.dev-tools-trigger,.historical-records-lab,.progress-simulation-notice')`),false)
 assert.equal(await evaluate(`document.querySelectorAll('.consumption-calendar .rdp-day_button[aria-label*="0 cigarrillos confirmados"]').length`),1)
 await evaluate(`localStorage.setItem('sinumo-dev-preview','true');localStorage.setItem('simulated','true')`)
 await send('Page.navigate',{url:base+'?dev=true&simulated=true'})
 await open()
 assert.equal(await evaluate(`!!document.querySelector('.dev-tools-trigger,.historical-records-lab,.progress-simulation-notice')`),false)
 assert.equal(await evaluate(`document.querySelectorAll('.consumption-calendar .rdp-day_button[aria-label*="0 cigarrillos confirmados"]').length`),1)
 assert.equal(browserErrors.length,0,JSON.stringify(browserErrors))
 console.log('PASS: production calendar uses persisted records; no DEV panel/data/activation through URL or localStorage')
}
