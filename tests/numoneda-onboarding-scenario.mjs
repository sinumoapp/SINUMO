import { seed as seedBase } from './numoneda-education-scenario.mjs'
export const seed = args => seedBase(args,true)
export default async function({assert,send,evaluate,waitFor,pause,base,browserErrors}) {
 const balance=()=>evaluate(`import('/src/services/numonedaWallet.js').then(m=>m.loadWallet())`)
 assert.equal((await balance()).balance,0)
 await waitFor(`!document.querySelector('.onboarding-content[inert]')`)
 await evaluate(`document.querySelector('.personalized-welcome button').click()`)
 await waitFor(`!!document.querySelector('.trusted-contact')&&!document.querySelector('.onboarding-content[inert]')`)
 await evaluate(`[...document.querySelectorAll('.trusted-contact button')].find(e=>e.textContent==='Ahora no').click()`)
 await waitFor(`!!document.querySelector('.home-screen')`)
 await waitFor(`import('/src/services/numonedaWallet.js').then(m=>m.loadWallet()).then(w=>w.balance===50)`)
 assert.equal((await balance()).transactions.length,1)
 assert.equal((await balance()).transactions[0].source,'onboarding')
 await pause(200);await send('Page.navigate',{url:base});await waitFor(`!!document.querySelector('.home-screen')`)
 assert.equal((await balance()).balance,50);assert.equal((await balance()).transactions.length,1)
 assert.deepEqual(browserErrors,[])
 console.log('PASS: new onboarding earns exactly 50 once, optional contact skip preserved, reload does not replay credit')
}
