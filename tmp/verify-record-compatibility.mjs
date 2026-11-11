import assert from 'node:assert/strict'
import { prepareDailyRecord, trackingSummary } from '../src/state/tracking.js'
process.env.TZ='America/Santiago'
const now=new Date(2026,10,9,12),start='2026-11-08'
const periods=[{id:'initial',validFrom:start,daily:10,price:5000,packSize:20}]
const metadata={trackingStartedOn:start}
const old={date:start,total:9,status:'confirmed',closed:true,confirmedAt:now.toISOString(),updatedAt:now.toISOString(),referenceId:'initial',trigger:'other',triggerNote:'Dato histórico',extension:'preservar',emotionObservations:[{emotionId:'happy',scope:'daily_general'}]}
const edited=prepareDailyRecord({date:start,total:'3',time:'23:50',emotionId:'calm'},old,periods,metadata,true,now)
assert.equal(edited.total,3);assert.equal(edited.time,'23:50');assert.equal(edited.trigger,'other');assert.equal(edited.triggerNote,'Dato histórico');assert.equal(edited.extension,'preservar');assert.deepEqual(edited.emotionObservations,old.emotionObservations)
const zero=prepareDailyRecord({date:start,total:'0',time:'',emotionId:'calm'},edited,periods,metadata,true,now)
assert.equal(zero.total,0);assert.equal(zero.time,null);assert.equal(zero.trigger,'other');assert.equal(zero.triggerNote,'Dato histórico')
assert.throws(()=>prepareDailyRecord({date:start,total:'',time:''},old,periods,metadata,true,now))
assert.throws(()=>prepareDailyRecord({date:start,total:'2',time:'25:00'},old,periods,metadata,true,now))
const explicit=prepareDailyRecord({date:start,total:'3',trigger:'',triggerNote:''},old,periods,metadata,true,now)
assert.equal(explicit.trigger,null);assert.equal(explicit.triggerNote,'')
const summary=trackingSummary([edited],periods,start,'2026-11-09')
assert.equal(summary.avoided,7);assert.equal(summary.savings,1750);assert.equal(summary.streak.count,1)
console.log('PASS: legacy triggers/extensions/emotions preserved, explicit zero, integer/HH:mm validation, unchanged savings/avoided/streak rules')
