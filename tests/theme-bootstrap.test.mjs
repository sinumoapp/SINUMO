import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { defaultPreferences, resolveTheme } from '../src/state/preferences.js'

const source=readFileSync(new URL('../public/theme-init.js',import.meta.url),'utf8')
function bootstrap(cache,systemDark,date=new Date()) {
  const root={dataset:{},style:{}}
  vm.runInNewContext(source,{
    localStorage:{getItem:()=>cache},matchMedia:()=>({matches:systemDark}),
    document:{documentElement:root,querySelector:()=>null},
    Date:class extends Date{constructor(...args){super(...(args.length?args:[date.getTime()]))}},
  })
  return root.dataset.theme
}

test('bootstrap antes de React coincide con el tema definitivo para todas las horas', () => {
  for(const theme of ['light','dark','system','schedule'])for(const dark of [true,false])for(let hour=0;hour<24;hour++) {
    const value={...defaultPreferences,theme},now=new Date(2026,10,7,hour,30)
    assert.equal(bootstrap(JSON.stringify({version:1,...value}),dark,now),resolveTheme(value,dark,now))
  }
})

test('caché ausente, inválida o bloqueada permite arrancar con la preferencia del dispositivo', () => {
  for(const cache of [null,'invalid','{}','{"version":99,"theme":"dark"}'])assert.equal(bootstrap(cache,true),'dark')
  const root={dataset:{},style:{}}
  vm.runInNewContext(source,{localStorage:{getItem(){throw new Error('Storage bloqueado')}},matchMedia:()=>({matches:false}),document:{documentElement:root,querySelector:()=>null}})
  assert.equal(root.dataset.theme,'light')
})
