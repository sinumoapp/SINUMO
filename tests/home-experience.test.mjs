import { test } from 'node:test'
import assert from 'node:assert/strict'
import { numoTips, prioritizedTips, tipCategories, homeTipsForStage } from '../src/data/numoTips.js'
import { emotions } from '../src/data/emotions.js'
import { prepareDailyRecord, trackingSummary, createReferencePeriod } from '../src/state/tracking.js'
import { emotionCalendarDay } from '../src/state/emotionCalendar.js'

test('consejos: IDs únicos, seis categorías y todo el contenido señalado como provisional',()=>{
  assert.equal(numoTips.length,15)
  assert.equal(new Set(numoTips.map(t=>t.id)).size,15)
  assert.deepEqual(new Set(numoTips.map(t=>t.category)),new Set(tipCategories.map(([id])=>id)))
  assert.ok(numoTips.every(t=>t.title&&t.shortMessage&&t.description&&t.action&&t.reviewed===false&&t.source===null))
})
test('priorizar nunca bloquea consejos; sin etapa se muestran primero los generales',()=>{
  for(const stage of ['precontemplation','contemplation','preparation','action','maintenance']){
    const tips=prioritizedTips(stage)
    assert.ok(tips[0].stages.includes(stage));assert.equal(tips.length,numoTips.length)
    assert.deepEqual(new Set(tips.map(t=>t.id)),new Set(numoTips.map(t=>t.id)))
  }
  for(const stage of [null,'indeterminate','not_applicable']){
    assert.equal(prioritizedTips(stage)[0].stages.length,0)
    assert.ok(homeTipsForStage(stage).every(tip=>!tip.stages.length))
  }
})
test('emoción general opcional conserva datos antiguos y no cambia las fórmulas',()=>{
  const now=new Date(2026,10,6,12),date='2026-11-06',metadata={trackingStartedOn:date}
  const periods=[createReferencePeriod({daily:'10',price:'5000',packSize:'20'},date)]
  const legacy=prepareDailyRecord({date,total:'9'},null,periods,metadata,true,now)
  const before=trackingSummary([legacy],periods,date,date)
  for(const emotion of emotions){
    const record=prepareDailyRecord({date,total:'9',emotionId:emotion.id},{...legacy,extension:'preservar',emotionObservations:[{emotionId:'sad',time:'10:00'}]},periods,metadata,true,now)
    assert.equal(record.emotionId,emotion.id);assert.equal(record.extension,'preservar')
    assert.equal(record.emotionObservations[0].emotionId,'sad')
    assert.deepEqual(trackingSummary([record],periods,date,date),before)
  }
  assert.equal(prepareDailyRecord({date,total:'0',emotionId:null},legacy,periods,metadata,true,now).total,0)
  assert.throws(()=>prepareDailyRecord({date,total:'9',emotionId:'inventada'},legacy,periods,metadata,true,now))
})
test('adaptador de calendario distingue ausencia, pendiente y cero confirmado sin perder emociones múltiples',()=>{
  const date='2026-11-06'
  const absent=emotionCalendarDay([],date)
  assert.equal(absent.hasDailyRecord,false);assert.equal(absent.total,null);assert.equal(absent.confirmedZero,false)
  const record={date,total:0,status:'pending',closed:false,emotionId:'calm',emotionObservations:[{emotionId:'happy',time:'09:00'},{emotionId:'sad',time:'12:00'}]}
  assert.equal(emotionCalendarDay([record],date).confirmedZero,false)
  const day=emotionCalendarDay([{...record,status:'confirmed',closed:true}],date,[{id:'future-example',date,emotionId:'stressed',time:'15:00'}])
  assert.equal(day.confirmedZero,true);assert.equal(day.total,0);assert.equal(day.emotions.length,4)
  assert.deepEqual(day.emotions.map(e=>e.emotionId),['calm','happy','sad','stressed'])
  assert.equal(emotionCalendarDay([],'no-es-fecha'),null)
})
