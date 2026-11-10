import assert from 'node:assert/strict'
import { getSavingsProgress } from '../src/state/progress.js'
import { trackingSummary } from '../src/state/tracking.js'
const confirmed = (date, total, referenceId='initial') => ({date,total,referenceId,status:'confirmed',closed:true,confirmedAt:'2026-11-09T10:00:00Z'})
const data = { metadata:{trackingStartedOn:'2026-10-01'},periods:[{id:'initial',validFrom:'2026-10-01',daily:10,price:5000,packSize:20},{id:'updated',validFrom:'2026-11-08',daily:8,price:6000,packSize:20}],records:[confirmed('2026-10-01',8),confirmed('2026-11-04',0),{...confirmed('2026-11-05',0),status:'pending'},confirmed('2026-11-07',12),confirmed('2026-11-08',4,'updated')] }
const before=JSON.stringify(data), result=getSavingsProgress(data,'2026-11-09',7)
assert.equal(result.total.savings,4200)
assert.equal(result.period.savings,3700)
assert.deepEqual(result.days.map(d=>[d.date,d.savings,d.accumulated]),[['2026-11-03',null,null],['2026-11-04',2500,3000],['2026-11-05',null,null],['2026-11-06',null,null],['2026-11-07',0,3000],['2026-11-08',1200,4200],['2026-11-09',null,null]])
assert.deepEqual(result.total,trackingSummary(data.records,data.periods,data.metadata.trackingStartedOn,'2026-11-09'))
const missingPrice=getSavingsProgress({...data,periods:data.periods.map(p=>p.id==='initial'?{...p,price:null}:p)},'2026-11-09')
assert.equal(missingPrice.total.savings,null)
assert.ok(missingPrice.days.every(d=>d.accumulated===null))
assert.equal(missingPrice.days.find(d=>d.date==='2026-11-08').savings,1200)
assert.equal(getSavingsProgress({records:[],periods:[],metadata:{}},'2026-11-09').total.savings,null)
assert.equal(JSON.stringify(data),before)
console.log('PASS: historical prices, confirmed zero, missing/pending gaps, excess consumption, no extrapolation, same Home formula, no mutation')
