import assert from 'node:assert/strict'
import { emotionCalendarDay, emotionCalendarMonth } from '../src/state/emotionCalendar.js'
import { trackingSummary } from '../src/state/tracking.js'
import { createHistoricalRecord, generateHistoricalRecords, historicalDataset } from '../src/components/development/historicalRecords.js'
import { emotions } from '../src/data/emotions.js'
import { parseDateOnly, serializeDateOnly } from '../src/utils/dateOnly.js'

process.env.TZ='America/Santiago'
const now=new Date(2026,10,9,12)
const today=serializeDateOnly(now)
const record=createHistoricalRecord({date:'2026-11-03',total:'0',emotionIds:['calm','happy','bored'],time:'09:15'},now)
assert.equal(record.total,0);assert.equal(record.time,null)
const data=historicalDataset([record],today)
const options={start:data.metadata.trackingStartedOn,today}
const realBefore=JSON.stringify(data),summaryBefore=trackingSummary(data.records,data.periods,options.start,today)
const day=emotionCalendarDay(data.records,'2026-11-03',[],options)
assert.equal(day.confirmedZero,true);assert.deepEqual(day.emotions.map(item=>item.emotionId),['calm','happy','bored'])
assert.ok(day.emotions.every(item=>item.scope==='daily_general'))
const empty=emotionCalendarDay(data.records,'2026-11-04',[],options)
assert.equal(empty.total,null);assert.equal(empty.status,'missing');assert.equal(empty.emotions.length,0)
const pending={...record,status:'pending',closed:false}
assert.equal(emotionCalendarDay([pending],record.date,[],options).total,null)
assert.equal(emotionCalendarDay([pending],record.date,[],options).emotions.length,0)
const duplicate={...record,total:5,updatedAt:'2026-11-09T20:00:00Z'}
assert.equal(emotionCalendarDay([duplicate,record],record.date,[],options).total,5)
const episode={...record,id:'episode-test',total:2,emotionId:'anxious',emotionObservations:[],time:'10:30'}
const withEpisodes=emotionCalendarDay([duplicate],record.date,[episode,{...episode,date:'2026-11-02'}],options)
assert.equal(withEpisodes.total,5);assert.equal(withEpisodes.episodes.length,1)
assert.equal(withEpisodes.emotions.at(-1).scope,'episode');assert.equal(withEpisodes.emotions.at(-1).time,'10:30')
assert.equal(emotionCalendarDay([record],record.date,[],{today,start:null}).total,null)
assert.equal(emotionCalendarDay([record],record.date,[],{today:'2026-11-02',start:'2026-11-01'}).total,null)
const crossDate={...record,emotionObservations:[{emotionId:'sad',date:'2026-11-04'},null,{emotionId:'invalid'}]}
assert.deepEqual(emotionCalendarDay([crossDate],record.date,[],options).emotions.map(e=>e.emotionId),['calm'])
assert.equal(emotionCalendarMonth(data,'2024-02-01',today).length,29)
assert.equal(emotionCalendarMonth(data,'2026-11-01',today).length,30)
assert.deepEqual(emotionCalendarMonth(data,'2026-09-01',today).slice(3,8).map(d=>d.date),['2026-09-04','2026-09-05','2026-09-06','2026-09-07','2026-09-08'])
assert.throws(()=>createHistoricalRecord({date:'2026-11-10',total:2},now))
assert.throws(()=>createHistoricalRecord({date:'2026-11-08',total:-1},now))
assert.throws(()=>createHistoricalRecord({date:'2026-11-08',total:2,time:'27:00'},now))
for(const days of [7,30]) {
 const records=generateHistoricalRecords(days,now)
 assert.equal(records.length,days===7?6:25)
 assert.equal(new Set(records.map(r=>r.date)).size,records.length)
 assert.ok(records.every(r=>r.developmentOnly&&r.date<=today&&parseDateOnly(r.date)))
 assert.ok(records.some(r=>r.total===0));assert.ok(records.some(r=>r.emotionObservations.length>0));assert.ok(records.some(r=>!r.emotionId))
 const simulation=historicalDataset(records,today)
 assert.equal(emotionCalendarMonth(simulation,'2026-11-01',today).length,30)
}
assert.equal(JSON.stringify(data),realBefore)
assert.deepEqual(trackingSummary(data.records,data.periods,options.start,today),summaryBefore)
assert.deepEqual(emotions.map(e=>e.id),['calm','stressed','anxious','sad','happy','bored','other','unknown'])
console.log('PASS: confirmed zero/missing/pending, multiple emotions/scopes, no cross-date leakage, latest totals, leap month, local DST, fictitious 7/30 days, validation, unchanged input/statistics')
