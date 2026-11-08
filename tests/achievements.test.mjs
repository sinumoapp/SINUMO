import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateAchievements } from '../src/state/achievements.js'
import { achievementDefinitions } from '../src/data/achievements.js'
import { numoTips } from '../src/data/numoTips.js'

const today = '2026-11-08'
const record = (date, extra = {}) => ({ date, total: 0, closed: true, status: 'confirmed', confirmedAt: '2026-11-08T15:00:00Z', ...extra })
const ids = data => evaluateAchievements(data, today).map(item => item.achievementId)

test('catalogue has exactly six stable, fully defined public achievements', () => {
  assert.equal(achievementDefinitions.length, 6)
  assert.equal(new Set(achievementDefinitions.map(item => item.id)).size, 6)
  for (const item of achievementDefinitions) {
    for (const key of ['title','description','category','icon','lockedAppearance','unlockedAppearance','unlockCondition','availability','requirement']) assert.ok(item[key])
    assert.notEqual(item.id, 'dev-animation-test')
  }
})
test('empty, pending, incomplete, invalid and future records never count', () => {
  assert.deepEqual(ids({}), [])
  for (const extra of [{ closed:false }, { status:'pending' }, { confirmedAt:null }, { total:-1 }, { total:'' }, { date:'2026-02-30' }, { date:'2026-11-09' }]) {
    assert.deepEqual(ids({ records:[record('2026-11-08', { emotionId:'happy', ...extra })] }), [])
  }
})
test('explicitly confirmed zero counts; emotion must be identified and saved', () => {
  assert.deepEqual(ids({ records:[record(today)] }), ['first-consumption-log'])
  for (const emotionId of [null, 'unknown', 'invalid']) assert.deepEqual(ids({ records:[record(today,{emotionId})] }), ['first-consumption-log'])
  assert.deepEqual(ids({ records:[record(today,{emotionId:'happy'})] }), ['first-consumption-log','first-emotion-log'])
})
test('seven distinct, nonconsecutive local dates count; duplicate episodes do not', () => {
  const records = ['2026-10-01','2026-10-03','2026-10-06','2026-10-09','2026-10-12','2026-10-20'].map(date => record(date))
  assert.ok(!ids({records:[...records,...records]}).includes('seven-recorded-days'))
  assert.ok(ids({records:[...records,record(today)]}).includes('seven-recorded-days'))
})
test('profile needs the completion event; tip needs stored action evidence, favorites alone do not imply opening', () => {
  assert.deepEqual(ids({ snapshot:{profile:{nickname:'Nombre'}, onboarding:{completed:false}} }), [])
  const completedAt = '2026-11-01T12:00:00Z'
  assert.deepEqual(evaluateAchievements({snapshot:{onboarding:{completed:true,completedAt}}},today), [{achievementId:'first-profile-created',occurredAt:completedAt}])
  const tipId = numoTips[0].id
  assert.deepEqual(ids({favorites:[tipId]}), ['first-numo-favorite'])
  assert.deepEqual(ids({achievementEvidence:{firstTipId:tipId,firstTipOpenedAt:completedAt}}), ['first-numo-tip-opened'])
  assert.deepEqual(ids({favorites:['missing'],achievementEvidence:{firstTipId:'missing',firstTipOpenedAt:completedAt}}), [])
})
test('legacy evidence without the original timestamp requests recognition rather than invented dates', () => {
  for (const candidate of evaluateAchievements({records:[record(today,{emotionId:'calm'})],favorites:[numoTips[0].id]},today)) assert.equal(candidate.occurredAt,null)
})
