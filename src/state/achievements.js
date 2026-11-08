import { getEmotion } from '../data/emotions.js'
import { getNumoTip } from '../data/numoTips.js'
import { isConfirmedRecord } from './tracking.js'
import { serializeDateOnly } from '../utils/dateOnly.js'

const validTimestamp = value => typeof value === 'string' && Number.isFinite(Date.parse(value))

// Only persisted, complete evidence is eligible. No UI state or inferred actions.
export function evaluateAchievements(data, today = serializeDateOnly(new Date())) {
  const confirmed = (data.records ?? []).filter(record => isConfirmedRecord(record, record.date, today))
  const candidates = []
  const add = (achievementId, occurredAt = null) => candidates.push({ achievementId, occurredAt })
  const onboarding = data.snapshot?.onboarding
  if (onboarding?.completed === true && validTimestamp(onboarding.completedAt)) add('first-profile-created', onboarding.completedAt)
  if (confirmed.length) add('first-consumption-log')
  if (confirmed.some(record => record.emotionId !== 'unknown' && getEmotion(record.emotionId))) add('first-emotion-log')
  if (getNumoTip(data.achievementEvidence?.firstTipId) && validTimestamp(data.achievementEvidence?.firstTipOpenedAt)) add('first-numo-tip-opened', data.achievementEvidence.firstTipOpenedAt)
  if ((data.favorites ?? []).some(id => getNumoTip(id))) add('first-numo-favorite')
  if (new Set(confirmed.map(record => record.date)).size >= 7) add('seven-recorded-days')
  return candidates
}
