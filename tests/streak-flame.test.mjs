import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createFlameMotion, FLAME_TIMING} from '../src/state/streakFlameMotion.js'

function fixture(){
 let clock=0,id=0
 const tasks=new Map(),events=[]
 const motion=createFlameMotion(mode=>events.push(mode),{schedule:(callback,delay)=>{const key=++id;tasks.set(key,{callback,due:clock+delay});return key},cancel:key=>tasks.delete(key)})
 const advance=ms=>{const end=clock+ms;while(true){const next=[...tasks].sort((a,b)=>a[1].due-b[1].due)[0];if(!next||next[1].due>end)break;clock=next[1].due;tasks.delete(next[0]);next[1].callback()}clock=end}
 return{motion,tasks,events,advance}
}

test('idle never creates timers, tap is repeatable and rapid requests do not stack',()=>{
 const f=fixture();assert.equal(f.motion.getSnapshot(),'idle');assert.equal(f.tasks.size,0)
 assert.equal(f.motion.play('tap'),true);assert.equal(f.motion.play('tap'),false);assert.equal(f.tasks.size,1)
 f.advance(FLAME_TIMING.tap-1);assert.equal(f.motion.getSnapshot(),'tap')
 f.advance(1);assert.equal(f.motion.getSnapshot(),'idle');assert.equal(f.motion.play('tap'),true)
 f.advance(FLAME_TIMING.tap);assert.deepEqual(f.events,['tap','idle','tap','idle'])
})

test('celebrate preempts tap, invalidates its callback and rejects duplicate celebration keys',()=>{
 const f=fixture();f.motion.play('tap');const stale=[...f.tasks.values()][0].callback
 assert.equal(f.motion.play('celebrate','real-event-1'),true);assert.equal(f.tasks.size,1)
 stale();assert.equal(f.motion.getSnapshot(),'celebrate')
 assert.equal(f.motion.play('tap'),false);assert.equal(f.motion.play('celebrate','real-event-1'),false)
 assert.equal(f.motion.play('celebrate','real-event-2'),false)
 f.advance(3000);assert.equal(f.motion.getSnapshot(),'idle')
 assert.equal(f.motion.play('celebrate','real-event-1'),false)
 assert.equal(f.motion.play('celebrate','real-event-2'),true)
})

test('global celebration blocks/cancels widget tap; reduced motion and disposal cannot leave locks',()=>{
 const f=fixture();f.motion.play('tap');f.motion.setTapDisabled(true)
 assert.equal(f.motion.getSnapshot(),'idle');assert.equal(f.tasks.size,0);assert.equal(f.motion.play('tap'),false)
 f.motion.setTapDisabled(false);f.motion.setReducedMotion(true);assert.equal(f.motion.play('tap'),true)
 f.advance(120);assert.equal(f.motion.getSnapshot(),'idle');assert.equal(f.motion.play('tap'),true)
 f.motion.dispose();const count=f.events.length;f.advance(10000);assert.equal(f.events.length,count);assert.equal(f.tasks.size,0)
 // React StrictMode may set up the same controller again after cleanup.
 assert.equal(f.motion.play('celebrate','same-mount'),true);f.motion.dispose()
 assert.equal(f.motion.play('celebrate','same-mount'),true)
})

test('inline artwork exactly preserves the four official paths, colors, opacity and viewBox',async()=>{
 const [master,jsx]=await Promise.all([readFile(new URL('../src/assets/images/racha-flame.svg',import.meta.url),'utf8'),readFile(new URL('../src/components/home/StreakArtwork.jsx',import.meta.url),'utf8')])
 const original=[...master.matchAll(/<path\b[\s\S]*?\/>/g)].map(match=>match[0])
 const inline=[...jsx.matchAll(/<path\b[\s\S]*?\/>/g)].map(match=>match[0])
 assert.equal(original.length,4);assert.equal(inline.length,4)
 assert.equal(master.match(/viewBox="([^"]+)"/)[1],jsx.match(/viewBox="([^"]+)"/)[1])
 for(let i=0;i<4;i++){
  assert.equal(original[i].match(/\bd="([^"]+)"/)[1],inline[i].match(/\bd="([^"]+)"/)[1])
  const attrs=Object.fromEntries(original[i].match(/style="([^"]+)"/)[1].split(';').map(pair=>pair.split(':')))
  const style=JSON.parse(inline[i].match(/style=\{(\{.*?\})\}/)[1])
  for(const key of ['fill','opacity','fill-opacity','stroke-width'])assert.equal(style[key.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())],attrs[key])
  const layer=['outer','middle','inner','core'][i]
  assert.ok(master.includes(`id="flame-${layer}"`));assert.ok(jsx.includes(`data-flame-layer="${layer}" className="streak-flame-layer"`))
  assert.equal(inline[i].includes('data-flame-layer'),false)
 }
})
