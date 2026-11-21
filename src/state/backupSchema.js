import { parseDateOnly } from '../utils/dateOnly.js'
import { normalizePhone } from '../utils/trustedContact.js'
import { normalizeGarden } from './motivesGarden.js'
import { walletBalance } from './numonedaWallet.js'
import { learningPath } from '../data/modules.js'
import { numoCosmetics, cosmeticConflicts } from '../data/numoCosmetics.js'
import { NUMONEDA_REWARDS } from '../data/numonedaEconomy.js'
import { preferenceErrors } from './preferences.js'
import { easyOnboardingFields } from './onboarding.js'

export const BACKUP_STORES = ['profile','clinical','consumption','referencePeriods','dailyRecords','episodes','onboarding','metadata','favoriteTips','preferences','achievements','notifications','notificationEvents','walletTransactions','walletClaims','walletPurchases','walletInventory','educationProgress']
export const BACKUP_METADATA = ['current','achievementEvidence','guided-tours']
export const BACKUP_LIMITS = { file: 16 * 1024 * 1024, plain: 10 * 1024 * 1024, rows: 30000, plants: 1000 }
const fail = () => { throw new Error('El respaldo contiene datos incompatibles o incompletos. No se ha reemplazado nada.') }
const check = condition => { if (!condition) fail() }
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x)
const text = (x, max = 240) => typeof x === 'string' && x.length <= max
const id = x => text(x,160) && /^[a-zA-Z0-9_:-]+$/.test(x)
const integer = x => Number.isSafeInteger(x) && x >= 0
const timestamp = x => text(x,40) && /^\d{4}-\d\d-\d\dT/.test(x) && Number.isFinite(Date.parse(x))
const nullableTime = x => x == null || timestamp(x)
function keys(value, allowed) { check(obj(value) && Object.keys(value).every(key => allowed.includes(key))) }
function safeTree(value, depth = 0) {
  check(depth < 18)
  if (value === null || typeof value === 'boolean') return
  if (typeof value === 'number') { check(Number.isFinite(value)); return }
  if (typeof value === 'string') { check(value.length <= 8000); return }
  check(obj(value) || Array.isArray(value))
  check(Object.keys(value).length <= BACKUP_LIMITS.rows)
  for (const [key, child] of Object.entries(value)) {
    check(!/^(?:__proto__|prototype|constructor|password|passwordConfirmation|token|accessToken|refreshToken|secret|cryptoKey|developmentOnly|simulated|simulation)$/i.test(key))
    safeTree(child, depth+1)
  }
}
const recordKeys = ['date','total','mode','status','closed','confirmedAt','updatedAt','referenceId','time','trigger','triggerNote','emotionId','emotionScope','emotionObservations']
function validateRecord(row, periods, episode = false) {
  keys(row, episode ? [...recordKeys,'id'] : recordKeys)
  check(Boolean(parseDateOnly(row.date)) && integer(row.total) && (!episode || row.total <= 10000) && ['confirmed','pending'].includes(row.status) && typeof row.closed === 'boolean')
  check(nullableTime(row.confirmedAt) && nullableTime(row.updatedAt))
  if (row.status === 'confirmed') check(row.closed && timestamp(row.confirmedAt))
  check(row.referenceId == null || periods.has(row.referenceId))
  check(row.time == null || typeof row.time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(row.time))
  check(row.triggerNote === undefined || text(row.triggerNote,200))
  check(row.emotionId == null || ['calm','stressed','anxious','sad','happy','bored','other','unknown'].includes(row.emotionId))
  check(row.emotionScope === undefined || ['daily_general','episode'].includes(row.emotionScope))
  check(row.mode === undefined || [episode?'episode':'daily_total'].includes(row.mode))
  check(row.trigger == null || ['stress','anxiety','boredom','meal','drink','social','routine','other','unknown'].includes(row.trigger))
  if (row.emotionObservations) {
    check(Array.isArray(row.emotionObservations) && row.emotionObservations.length <= 30)
    for (const observation of row.emotionObservations) {
      keys(observation,['emotionId','scope','date','episodeId','time'])
      check(['calm','stressed','anxious','sad','happy','bored','other','unknown'].includes(observation.emotionId))
      check(!observation.date || observation.date === row.date)
      check(!observation.episodeId || episode)
      check(observation.scope === undefined || ['daily_general','episode'].includes(observation.scope))
      check(observation.time == null || typeof observation.time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(observation.time))
    }
  }
}

// Closed format dispatcher: future versions must supply an explicit migration.
export function migrateBackupPayload(payload) {
  check(payload?.schemaVersion === 1 && payload.databaseVersion === 5)
  return validateBackupPayload(payload)
}
export function validateBackupPayload(payload) {
  safeTree(payload)
  keys(payload,['schemaVersion','databaseVersion','createdAt','stores','garden'])
  check(payload.schemaVersion === 1 && payload.databaseVersion === 5 && timestamp(payload.createdAt))
  keys(payload.stores,BACKUP_STORES)
  const s = payload.stores
  let total = 0
  for (const name of BACKUP_STORES) {
    check(Array.isArray(s[name])); total += s[name].length
    const seen = new Set()
    for (const row of s[name]) {
      const key = row?.[name === 'dailyRecords' ? 'date' : 'id']
      check(obj(row) && id(key) && !seen.has(key)); seen.add(key)
    }
  }
  check(total <= BACKUP_LIMITS.rows)
  for (const name of ['profile','clinical','consumption','onboarding','preferences']) {
    check(s[name].length <= 1)
    for (const row of s[name]) { keys(row,['id','value']); check(row.id === 'current' && obj(row.value)) }
  }
  const profile = s.profile[0]?.value
  if (profile) {
    keys(profile,['avatarId','nickname','gender','trustedContact'])
    check(text(profile.nickname,500) && (profile.avatarId == null || /^avatar_0[1-9]$/.test(profile.avatarId)))
    check(profile.gender == null || ['hombre','mujer','otro'].includes(profile.gender))
    if (profile.trustedContact != null) {
      keys(profile.trustedContact,['name','phone'])
      check(text(profile.trustedContact.name,80) && profile.trustedContact.name.trim() && normalizePhone(profile.trustedContact.phone) === profile.trustedContact.phone)
    }
  }
  const clinical = s.clinical[0]?.value
  if (clinical) {
    keys(clinical,['answers','results','completed','readinessStage','readinessEvaluatedAt'])
    check(obj(clinical.answers) && obj(clinical.completed) && (clinical.results === undefined || obj(clinical.results)))
    check(nullableTime(clinical.readinessEvaluatedAt))
    for (const group of ['answers','completed']) keys(clinical[group],['fagerstrom','richmond','readiness'])
    for (const value of Object.values(clinical.completed)) check(typeof value === 'boolean')
    for (const answers of Object.values(clinical.answers)) {
      check(obj(answers) && Object.keys(answers).length <= 50)
      for (const value of Object.values(answers)) check(text(value,80))
    }
    check(clinical.readinessStage == null || ['precontemplation','contemplation','preparation','action','maintenance','not_applicable','indeterminate'].includes(clinical.readinessStage))
    if (clinical.results) {
      keys(clinical.results,['fagerstrom','richmond'])
      for (const result of Object.values(clinical.results)) if(result!==null){
        keys(result,['score','classification']);check(integer(result.score) && result.score<=100 && (result.classification===null || text(result.classification,200)))
      }
    }
  }
  const consumption = s.consumption[0]?.value
  if (consumption) {
    keys(consumption,['values','completed']); check(obj(consumption.values) && typeof consumption.completed === 'boolean')
    keys(consumption.values,['daily','price','packSize','startYear','stopped','quitDate'])
    for (const value of Object.values(consumption.values)) check(text(value,40))
    for (const field of ['daily','price','packSize','startYear']) check(!consumption.values[field] || /^\d{1,12}$/.test(consumption.values[field]))
    check(consumption.values.stopped === undefined || ['','yes','no'].includes(consumption.values.stopped))
    check(!consumption.values.quitDate || Boolean(parseDateOnly(consumption.values.quitDate)))
  }
  const onboarding = s.onboarding[0]?.value
  if (onboarding) {
    keys(onboarding,['completed','completedAt','page','readinessView','skipped','easyStep'])
    check(typeof onboarding.completed === 'boolean' && nullableTime(onboarding.completedAt))
    if (onboarding.completed) check(timestamp(onboarding.completedAt) && profile && clinical && consumption)
    check(onboarding.page === undefined || ['dashboard','process','fagerstrom','richmond','readiness','consumption','personalization','welcome','trusted-contact'].includes(onboarding.page))
    check(onboarding.readinessView === undefined || ['situation','intention','attempt24h','result'].includes(onboarding.readinessView))
    check(onboarding.easyStep === undefined || Number.isInteger(onboarding.easyStep) && Boolean(easyOnboardingFields[onboarding.easyStep]))
    if (onboarding.skipped) { keys(onboarding.skipped,['process','consumption']);for(const value of Object.values(onboarding.skipped))check(typeof value==='boolean') }
  }
  if (s.preferences.length) {
    keys(s.preferences[0].value,['theme','darkStart','darkEnd','soundEnabled','volume','voiceId','autoTutorials','interfaceMode'])
    check(!preferenceErrors(s.preferences[0].value))
  }
  for (const row of s.metadata) {
    keys(row,['id','value']); check(BACKUP_METADATA.includes(row.id) && obj(row.value))
    if (row.id === 'current') {
      keys(row.value,['profileCreatedAt','trackingStartedOn'])
      check(nullableTime(row.value.profileCreatedAt) && (row.value.trackingStartedOn == null || Boolean(parseDateOnly(row.value.trackingStartedOn))))
    } else if (row.id === 'achievementEvidence') {
      keys(row.value,['firstTipId','firstTipOpenedAt']); check(id(row.value.firstTipId) && timestamp(row.value.firstTipOpenedAt))
    } else for (const [key,tour] of Object.entries(row.value)) {
      keys(tour,['id','version','status','updatedAt'])
      check(id(tour.id) && integer(tour.version) && tour.version > 0 && key === `${tour.id}-v${tour.version}` && ['in-progress','completed','skipped'].includes(tour.status) && timestamp(tour.updatedAt))
    }
  }
  const periods = new Set(s.referencePeriods.map(row=>row.id))
  for (const row of s.referencePeriods) {
    keys(row,['id','validFrom','daily','price','packSize'])
    check(Boolean(parseDateOnly(row.validFrom)))
    for (const field of ['daily','price','packSize']) check(row[field] == null || integer(row[field]))
  }
  for (const row of s.dailyRecords) validateRecord(row,periods)
  for (const row of s.episodes) validateRecord(row,periods,true)
  for (const row of s.favoriteTips) keys(row,['id'])
  for (const row of s.achievements) {
    keys(row,['id','achievementId','unlockedAt','unlocked','dateKind','occurredAt','recognizedAt'])
    check(row.id === row.achievementId && row.unlocked === true && timestamp(row.unlockedAt) && nullableTime(row.occurredAt) && nullableTime(row.recognizedAt))
    check(row.dateKind === undefined || ['obtained','recognized'].includes(row.dateKind))
  }
  for (const row of s.notifications) {
    keys(row,['id','eventKey','type','achievementId','title','message','createdAt','readAt'])
    check(row.id === row.eventKey && text(row.title,240) && text(row.message,2000) && timestamp(row.createdAt) && nullableTime(row.readAt))
    check(id(row.type) && (row.achievementId===undefined || id(row.achievementId)))
    if (row.achievementId) check(s.achievements.some(entry=>entry.id===row.achievementId))
  }
  for (const row of s.notificationEvents) keys(row,['id'])
  for (const row of s.notifications) check(s.notificationEvents.some(event=>event.id===row.eventKey))
  for (const row of s.educationProgress) {
    keys(row,['id','version','policyId','completedAt'])
    const node = learningPath.find(node=>node.id===row.id)
    check(node && row.version === node.version && id(row.policyId) && timestamp(row.completedAt))
    const index=learningPath.indexOf(node)
    check(learningPath.slice(0,index).every(previous=>s.educationProgress.some(entry=>entry.id===previous.id)))
  }
  const claims = new Map(s.walletClaims.map(row=>[row.id,row]))
  check(s.walletPurchases.length<=numoCosmetics.length && s.walletInventory.length<=numoCosmetics.length)
  for(const purchase of s.walletPurchases) check(numoCosmetics.some(item=>item.id===purchase.id))
  for (const row of s.walletClaims) {
    keys(row,['id','status','createdAt','policy'])
    check(timestamp(row.createdAt) && (row.id === 'policy:v1' ? row.status === 'initialized' && row.policy === 'future-events-only' : ['granted','historical-no-credit'].includes(row.status)))
    check(row.id === 'policy:v1' || ['reward:onboarding','reward:first-consumption-log','reward:first-motive'].includes(row.id) || learningPath.some(node=>row.id===`reward:education:${node.id}`))
  }
  for (const row of s.walletTransactions) {
    keys(row,['id','type','amount','source','concept','createdAt'])
    check(timestamp(row.createdAt) && id(row.source) && text(row.concept,240))
    if (row.type === 'earn') {
      check(claims.get(row.id)?.status === 'granted' && NUMONEDA_REWARDS[row.source]?.amount === row.amount)
      check(['module','activity'].includes(row.source) ? s.educationProgress.some(entry=>row.id===`reward:education:${entry.id}`) : row.id===`reward:${row.source}`)
    } else check(row.type === 'spend' && row.id === `purchase:${row.source}` && s.walletPurchases.some(p=>p.id===row.source&&p.price===row.amount))
  }
  for (const claim of claims.values()) if (claim.status === 'granted') check(s.walletTransactions.some(row=>row.id===claim.id&&row.type==='earn'))
  if (s.walletTransactions.length || s.walletPurchases.length || s.walletInventory.length) check(claims.has('policy:v1'))
  walletBalance(s.walletTransactions)
  for (const row of s.walletPurchases) {
    keys(row,['id','transactionId','price','createdAt'])
    check(timestamp(row.createdAt) && row.transactionId===`purchase:${row.id}` && s.walletTransactions.some(t=>t.id===row.transactionId&&t.amount===row.price&&t.type==='spend'))
    check(s.walletInventory.some(item=>item.id===row.id))
  }
  const equipped=[]
  for (const row of s.walletInventory) {
    keys(row,['id','acquiredAt','equipped']); const item=numoCosmetics.find(item=>item.id===row.id)
    check(item && timestamp(row.acquiredAt) && typeof row.equipped==='boolean' && s.walletPurchases.some(p=>p.id===row.id))
    if (row.equipped) { check(equipped.every(other=>!cosmeticConflicts[item.category].includes(other))); equipped.push(item.category) }
  }
  if (payload.garden !== null) {
    check(obj(payload.garden) && Array.isArray(payload.garden.plants))
    check(payload.garden.version === 2 && payload.garden.plants.length <= BACKUP_LIMITS.plants)
    keys(payload.garden,['version','plants'])
    for (const plant of payload.garden.plants) {
      keys(plant,['id','text','stage','firstWaterPending','position','species','variant','createdAt','lastWateredAt','needsWater'])
      check(id(plant.id) && integer(plant.position) && plant.position<=3000 && (plant.variant===undefined || integer(plant.variant)&&plant.variant<4))
      check(plant.firstWaterPending===undefined || typeof plant.firstWaterPending==='boolean')
      check(plant.needsWater===undefined || typeof plant.needsWater==='boolean')
    }
    normalizeGarden(payload.garden)
  }
  // A recovered historical event must not become a new coin reward on startup.
  if (claims.has('policy:v1')) {
    if (onboarding?.completed) check(claims.has('reward:onboarding'))
    if (payload.garden?.plants.length) check(claims.has('reward:first-motive'))
    if (s.dailyRecords.some(row=>row.status==='confirmed')) check(claims.has('reward:first-consumption-log'))
  }
  return payload
}

export function backupSummary(payload) {
  validateBackupPayload(payload)
  return { createdAt: payload.createdAt, formatVersion: 1, records: payload.stores.dailyRecords.length, motives: payload.garden?.plants.length ?? 0, education: payload.stores.educationProgress.length, profile: Boolean(payload.stores.profile.length), inventory: payload.stores.walletInventory.length }
}
