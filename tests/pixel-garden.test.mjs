import assert from 'node:assert/strict'
import {pixelPlantPosition,pixelWorldWidth,nearestPlantingSlot} from '../src/components/garden/pixelGardenLayout.js'
const used=new Set()
for(let i=0;i<100;i++){const point=pixelPlantPosition(i);assert.ok(!used.has(point.x));used.add(point.x);assert.ok(point.bottom>=120&&point.bottom<=150);assert.ok(point.x<pixelWorldWidth([{position:i}]))}
assert.equal(pixelWorldWidth([]),2880)
assert.equal(pixelWorldWidth([{position:24}]),8640)
assert.equal(nearestPlantingSlot(480,[{id:'one',position:0}], 'one',2880),1)
assert.equal(nearestPlantingSlot(480,[{id:'one',position:0},{id:'two',position:1}], 'one',2880),null)
assert.equal(nearestPlantingSlot(125,[], 'one',2880),null)
console.log('PASS: spacious planting zones, ground anchoring, world expansion and forbidden/occupied target rejection')
