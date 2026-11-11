import test from 'node:test'
import assert from 'node:assert/strict'
import { canAutoStartTour, createTourRecord, tourKey } from '../src/state/guidedTours.js'
import { guidedTours, homeTour } from '../src/data/guidedTours.js'
import { placeTourCard } from '../src/utils/tourGeometry.js'
import { normalizePreferences, preferenceErrors } from '../src/state/preferences.js'

test('four sections share stable independent tutorial configurations; Home is unchanged', () => {
  assert.deepEqual(Object.keys(guidedTours), ['home','garden','modules','progress'])
  assert.deepEqual(Object.values(guidedTours).map(tourKey), ['home-tour-v1','garden-tour-v1','modules-tour-v1','progress-tour-v1'])
  assert.deepEqual(Object.values(guidedTours).map(tour=>tour.steps.length), [3,4,3,3])
  assert.equal(tourKey(homeTour), 'home-tour-v1')
  assert.equal(homeTour.steps.length, 3)
  assert.equal(new Set(homeTour.steps.map(step => step.id)).size, 3)
  assert.deepEqual(homeTour.steps.map(step => step.target), ['home-savings-widget','home-record-consumption','home-sos'])
  assert.ok(homeTour.steps.every(step => !step.onAdvance))
})

test('unseen/interrupted tours can start; terminal versions and disabled preferences cannot', () => {
  const key = tourKey(homeTour)
  assert.equal(canAutoStartTour(homeTour), true)
  assert.equal(canAutoStartTour(homeTour, {[key]:{status:'in-progress'}}), true)
  for(const status of ['completed','skipped']) assert.equal(canAutoStartTour(homeTour, {[key]:{status}}), false)
  assert.equal(canAutoStartTour(homeTour, {}, false), false)
  assert.equal(canAutoStartTour({...homeTour,version:2}, {[key]:{status:'completed'}}), true)
  const now=new Date('2026-11-10T12:00:00Z')
  assert.deepEqual(createTourRecord(homeTour,'completed',now), {id:'home-tour',version:1,status:'completed',updatedAt:now.toISOString()})
  assert.throws(()=>createTourRecord(homeTour,'rewarded'),/no válido/)
  assert.throws(()=>createTourRecord({...homeTour,version:0},'completed'))
})

test('old preferences default to automatic tours without changing other preferences', () => {
  const original={theme:'dark',soundEnabled:true,volume:23,darkStart:'22:00',darkEnd:'06:00'}
  const normalized=normalizePreferences(original)
  assert.equal(normalized.autoTutorials,true)
  for(const [key,value] of Object.entries(original)) assert.equal(normalized[key],value)
  assert.equal(normalizePreferences({...original,autoTutorials:false}).autoTutorials,false)
  assert.ok(preferenceErrors({...normalized,autoTutorials:'yes'}))
  assert.equal(original.autoTutorials,undefined)
})

test('placement respects preferred space and flips away from an edge', () => {
  const bounds={left:12,top:12,right:378,bottom:700}
  const rect=(left,top,width,height)=>({left,top,right:left+width,bottom:top+height,width,height})
  const size={width:340,height:220}
  const above=placeTourCard(rect(30,450,160,100),size,bounds,'top')
  assert.equal(above.side,'top');assert.ok(above.top>=12);assert.ok(above.top+220<=450-16)
  const below=placeTourCard(rect(12,20,160,100),size,bounds,'top')
  assert.equal(below.side,'bottom');assert.ok(below.top>=136)
  assert.ok(below.left>=12&&below.left+below.width<=378)
  const narrow=placeTourCard(rect(12,178,142,260),{width:138,height:330},{left:12,top:12,right:308,bottom:448},'right')
  assert.equal(narrow.side,'right');assert.ok(narrow.left>=170);assert.ok(narrow.top+330<=448)
  assert.equal(placeTourCard(rect(0,0,320,568),size,{left:12,top:12,right:308,bottom:556}),null)
})
