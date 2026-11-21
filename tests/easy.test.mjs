import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizePreferences,preferenceErrors } from '../src/state/preferences.js'
import { validateBackupPayload } from '../src/state/backupSchema.js'
import { backupFixture } from './backup-fixture.mjs'
import { getDailyProgress,getSavingsProgress } from '../src/state/progress.js'
import { easyInstructions } from '../src/data/easyInstructions.js'

test('interface mode defaults compatibly, validates and survives the backup contract',()=>{
  const old={theme:'dark',soundEnabled:true,volume:22,autoTutorials:false}
  assert.equal(normalizePreferences(old).interfaceMode,'normal')
  const easy=normalizePreferences({...old,interfaceMode:'easy'})
  assert.equal(easy.interfaceMode,'easy');for(const [key,value]of Object.entries(old))assert.equal(easy[key],value)
  assert.equal(preferenceErrors(easy),'')
  assert.ok(preferenceErrors({...easy,interfaceMode:'unknown'}))
  const fixture=backupFixture();fixture.stores.preferences[0].value=easy
  assert.equal(validateBackupPayload(fixture).stores.preferences[0].value.interfaceMode,'easy')
})
test('shared period selectors distinguish confirmed zero, missing and pending; estimates use the same references',()=>{
  const fixture=backupFixture(),data={records:[fixture.stores.dailyRecords[0],{...fixture.stores.dailyRecords[0],date:'2026-02-04',total:0},{...fixture.stores.dailyRecords[0],date:'2026-02-05',total:4,status:'pending',closed:false}],periods:fixture.stores.referencePeriods,metadata:fixture.stores.metadata[0].value}
  const progress=getDailyProgress(data,'2026-02-06',7),savings=getSavingsProgress(data,'2026-02-06',7)
  assert.equal(progress.days.find(day=>day.date==='2026-02-04').total,0)
  assert.equal(progress.days.find(day=>day.date==='2026-02-05').status,'pending')
  assert.equal(progress.days.find(day=>day.date==='2026-02-06').status,'missing')
  assert.equal(savings.period.avoided,18);assert.equal(savings.period.savings,4500)
  assert.equal(progress.days.filter(day=>day.total!==null).reduce((sum,day)=>sum+day.total,0),2)
})
test('all Easy instructions are usable without recordings or synthesized fallbacks',()=>{
  assert.deepEqual(Object.keys(easyInstructions),['home','record','learn','progress'])
  for(const instruction of Object.values(easyInstructions)){
    assert.ok(instruction.id.startsWith('easy-'));assert.ok(instruction.text)
    assert.equal(instruction.audioUrl,null);assert.equal(instruction.audioAvailable,false)
  }
})
