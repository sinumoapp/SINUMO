import test from 'node:test'
import assert from 'node:assert/strict'
import { createSosProcess, SOS_DURATION, SOS_PHRASES, SOS_TIMING } from '../src/state/sosProcess.js'

function fixture() {
  let time = 0, id = 0
  const tasks = new Map(), states = []
  const process = createSosProcess(state => states.push({ ...state, time }), {
    now: () => time,
    schedule: (callback, delay) => { const key = ++id; tasks.set(key, { callback, due: time + delay }); return key },
    cancel: key => tasks.delete(key),
  })
  const advance = ms => {
    const end = time + ms
    for (let guard = 0; guard < 200; guard++) {
      const next = [...tasks].sort((a,b) => a[1].due-b[1].due)[0]
      if (!next || next[1].due > end) break
      time = next[1].due; tasks.delete(next[0]); next[1].callback()
    }
    time = end
  }
  return { process, states, tasks, advance }
}

test('single entry, four phrases in order, three exactly timed 4-2-6 cycles', () => {
  const f = fixture()
  assert.equal(f.process.start({x:12,y:34}), true)
  assert.equal(f.process.start({x:80,y:90}), false)
  assert.equal(f.tasks.size,1)
  f.advance(67200)
  assert.equal(f.process.getSnapshot().phase,'completed')
  assert.equal(f.tasks.size,0)
  assert.deepEqual(f.states.filter(s => s.phase==='phrases' && s.phraseStep==='entering').map(s => SOS_PHRASES[s.phraseIndex]),['Prueba 1','Prueba 2','Prueba 3','Prueba 4'])
  const phases=f.states.filter(s => s.phase==='breathing')
  assert.deepEqual(phases.map(s => [s.cycle,s.breath,s.duration]), [1,2,3].flatMap(cycle=>[[cycle,'inhale',4000],[cycle,'pause',2000],[cycle,'exhale',6000]]))
  assert.equal(phases[0].time,SOS_DURATION+4*2700)
  for(let i=1;i<phases.length;i++) assert.equal(phases[i].time-phases[i-1].time,phases[i-1].duration)
})
test('stop from every phase cancels all pending work and allows a fresh session', () => {
  for(const elapsed of [100,1000,4000,7000,31201,35300,38000,67200]) {
    const f=fixture();f.process.start({x:0,y:0});f.advance(elapsed);f.process.stop()
    assert.equal(f.tasks.size,0);const count=f.states.length;f.advance(100000)
    assert.equal(f.states.length,count);assert.equal(f.process.getSnapshot().phase,'idle')
    assert.equal(f.process.start({x:3,y:4}),true)
    f.process.dispose();assert.equal(f.tasks.size,0)
  }
})
test('hidden tabs freeze a single phase and resume its remaining time without catch-up', () => {
  const f=fixture();f.process.start({x:0,y:0});f.advance(11600+1500)
  f.process.setPaused(true);assert.equal(f.tasks.size,0)
  f.advance(90000);assert.equal(f.process.getSnapshot().breath,'inhale')
  f.process.setPaused(false);assert.equal(f.tasks.size,1)
  f.advance(2499);assert.equal(f.process.getSnapshot().breath,'inhale')
  f.advance(1);assert.equal(f.process.getSnapshot().breath,'pause')
})
test('optional pause can be skipped for all cycles or interrupted immediately', () => {
  const f=fixture();f.process.start({x:0,y:0});f.advance(11600);f.process.setSkipPause(true);f.advance(30000)
  assert.equal(f.process.getSnapshot().phase,'completed')
  assert.equal(f.states.filter(s => s.breath==='pause').length,0)
  const g=fixture();g.process.start({x:0,y:0});g.advance(15600);assert.equal(g.process.getSnapshot().breath,'pause')
  g.process.setSkipPause(true);assert.equal(g.process.getSnapshot().breath,'exhale');assert.equal(g.tasks.size,1)
})
test('reduced motion preserves readable phrases and the breathing cadence', () => {
  const f=fixture();f.process.start({x:0,y:0},true);f.advance(0)
  assert.equal(f.process.getSnapshot().phraseStep,'holding')
  f.advance(6000);assert.equal(f.process.getSnapshot().phase,'breathing')
  f.advance(36000);assert.equal(f.process.getSnapshot().phase,'completed')
  assert.equal(f.tasks.size,0)
})


test('short phrases, rapid input deduplication and stale timer cancellation', () => {
  assert.equal(SOS_TIMING.phraseEnter + SOS_TIMING.phraseHold + SOS_TIMING.phraseExit, 2700)
  const f = fixture(); f.process.start({x:0,y:0}); f.advance(800)
  const stale = [...f.tasks.values()][0].callback
  assert.equal(f.process.advancePhrase(), true)
  assert.equal(f.process.advancePhrase(), false)
  assert.equal(f.tasks.size, 1)
  stale(); assert.equal(f.process.getSnapshot().phraseStep, 'leaving')
  f.advance(600); assert.equal(f.process.getSnapshot().phraseIndex, 1)
  assert.equal(f.process.advancePhrase(), false)
  f.advance(300); assert.equal(f.process.advancePhrase(), true)
  f.advance(900); assert.equal(f.process.advancePhrase(), true)
  f.advance(900); assert.equal(f.process.getSnapshot().phraseIndex, 3)
  assert.equal(f.process.advancePhrase(), true)
  f.advance(600); assert.equal(f.process.getSnapshot().phase, 'breathing')
  assert.equal(f.process.advancePhrase(), false)
  f.advance(36000); assert.equal(f.process.getSnapshot().phase, 'completed')
  assert.equal(f.process.advancePhrase(), false); assert.equal(f.tasks.size, 0)
})

test('opening support pauses the current phrase and blocks advance', () => {
  const f=fixture(); f.process.start({x:0,y:0}); f.advance(1000)
  f.process.setPaused(true); assert.equal(f.process.advancePhrase(),false)
  f.advance(60000); assert.equal(f.process.getSnapshot().phraseIndex,0)
  f.process.setPaused(false); f.advance(399); assert.equal(f.process.getSnapshot().phraseStep,'entering')
  f.advance(1); assert.equal(f.process.getSnapshot().phraseStep,'holding')
})
