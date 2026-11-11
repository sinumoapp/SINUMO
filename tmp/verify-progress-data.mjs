import assert from 'node:assert/strict'
import { getDailyProgress } from '../src/state/progress.js'

process.env.TZ = 'America/Santiago'
const confirmed = (date, total, updatedAt = '2026-11-08T10:00:00Z') => ({date,total,status:'confirmed',closed:true,confirmedAt:updatedAt,updatedAt})
const data = {
  metadata:{trackingStartedOn:'2026-10-01'},
  periods:[{id:'new',validFrom:'2026-11-01',daily:8},{id:'initial',validFrom:'2026-10-01',daily:12}],
  records:[confirmed('2026-11-02',4),confirmed('2026-11-03',0),confirmed('2026-11-05',8),confirmed('2026-11-05',3,'2026-11-08T11:00:00Z'),confirmed('2026-11-06',2),{...confirmed('2026-11-06',7,'2026-11-08T12:00:00Z'),status:'pending',closed:false},confirmed('2026-11-08',1),confirmed('2026-11-09',99)],
}
const before=JSON.stringify(data)
const result=getDailyProgress(data,'2026-11-08')
assert.deepEqual(result.days.map(row=>[row.date,row.total,row.status]),[
  ['2026-11-02',4,'confirmed'],['2026-11-03',0,'confirmed'],['2026-11-04',null,'missing'],['2026-11-05',3,'confirmed'],['2026-11-06',null,'pending'],['2026-11-07',null,'missing'],['2026-11-08',1,'confirmed'],
])
assert.equal(result.initialConsumption,12)
assert.equal(JSON.stringify(data),before)
assert.equal(getDailyProgress(data,'2026-11-08',30).days.length,30)
assert.equal(getDailyProgress({},'2026-11-08').hasConfirmedRecords,false)
assert.ok(getDailyProgress({},'2026-11-08').days.every(day=>day.total===null))
const zero=getDailyProgress({...data,records:[confirmed('2026-11-08',0)]},'2026-11-08')
assert.equal(zero.days.at(-1).total,0);assert.equal(zero.hasConfirmedRecords,true)
assert.equal(getDailyProgress({...data,periods:[{validFrom:'2026-10-01',daily:0}]},'2026-11-08').initialConsumption,0)
assert.equal(getDailyProgress({...data,periods:[]},'2026-11-08').initialConsumption,null)
// The local spring DST change must not skip or repeat a calendar date.
assert.deepEqual(getDailyProgress({},'2026-09-09').days.map(day=>day.date),['2026-09-03','2026-09-04','2026-09-05','2026-09-06','2026-09-07','2026-09-08','2026-09-09'])
console.log('PASS: replacement totals, latest versions, pending vs missing vs confirmed zero, no mutation, 7/30 days, initial baseline, Chile local dates/DST')
