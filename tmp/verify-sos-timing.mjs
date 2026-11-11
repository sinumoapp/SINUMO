import assert from 'node:assert/strict'
import { createSosProcess, SOS_TIMING, SOS_PHRASES } from '../src/state/sosProcess.js'

assert.deepEqual(SOS_TIMING,{phraseEnter:1500,phraseHold:2500,phraseExit:1500,inhale:4000,pause:2000,exhale:6000,cycles:3})
let clock=0, task, id=0
const trace=[]
const controller=createSosProcess(state=>trace.push({...state,time:clock}),{now:()=>clock,schedule:(fn,ms)=>{task={fn,ms,id:++id};return id},cancel:()=>{task=null}})
controller.start({x:0,y:0})
assert.equal(controller.start({x:1,y:1}),false)
while(task){const next=task;task=null;clock+=next.ms;next.fn()}
for(let index=0;index<SOS_PHRASES.length;index++) {
  const steps=trace.filter(s=>s.phase==='phrases'&&s.phraseIndex===index)
  assert.deepEqual(steps.map(s=>s.phraseStep),['entering','holding','leaving'])
  assert.deepEqual(steps.map(s=>s.duration),[1500,2500,1500])
  assert.equal(steps[0].time,800+index*5500)
}
assert.deepEqual(trace.filter(s=>s.phase==='breathing').map(s=>[s.cycle,s.breath,s.duration]),[1,2,3].flatMap(cycle=>[['inhale',4000],['pause',2000],['exhale',6000]].map(([breath,ms])=>[cycle,breath,ms])))
assert.equal(trace.at(-1).phase,'completed')
controller.stop();assert.equal(task,null)
console.log('PASS: phrase sequence 1500/2500/1500, no gaps, unchanged three breathing cycles, cancellation')
