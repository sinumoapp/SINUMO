export { seed } from './achievements-scenario.mjs'

export default async function verify({ assert, send, evaluate, waitFor, pause, base, browserErrors }) {
  for (const suffix of ['', '?dev=true&lab=1#dev-animation-test']) {
    if (suffix) {
      await send('Page.navigate', { url: base + suffix })
      await waitFor(`!!document.querySelector('.home-screen')`)
    }
    await pause(500)
    assert.equal(await evaluate(`!!document.querySelector('.dev-tools-trigger,.dev-dialog,.achievement-lab')`), false)
  }
  assert.deepEqual(browserErrors, [])
  console.log('Production: no developer tools or animation laboratory')
}
