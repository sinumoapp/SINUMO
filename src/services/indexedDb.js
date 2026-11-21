import { reductionStreak, isConfirmedRecord } from '../state/tracking.js'
import { rewardInTransaction } from '../state/numonedaWallet.js'
import { serializeDateOnly } from '../utils/dateOnly.js'
import { achievementDefinitions } from '../data/achievements.js'
import { createTourRecord, tourKey } from '../state/guidedTours.js'
export const DATABASE_NAME = 'sinumo-local'
export const DATABASE_VERSION = 5
const stores = ['profile', 'clinical', 'consumption', 'referencePeriods', 'dailyRecords', 'episodes', 'onboarding', 'metadata', 'favoriteTips', 'preferences', 'achievements', 'notifications', 'notificationEvents', 'walletTransactions', 'walletClaims', 'walletPurchases', 'walletInventory', 'educationProgress']
let connection

export function openDatabase() {
  if (!globalThis.indexedDB) return Promise.reject(new Error('Este navegador no permite almacenamiento IndexedDB.'))
  if (!connection) connection = new Promise((resolve, reject) => {
    let blocked = false
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      for (const name of stores) if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: name === 'dailyRecords' ? 'date' : 'id' })
    }
    request.onerror = () => { connection = null; reject(request.error) }
    request.onblocked = () => { blocked = true; connection = null; reject(new Error('Cierra otras pestañas de SINUMO para actualizar el almacenamiento.')) }
    request.onsuccess = () => {
      const db = request.result
      if (blocked) { db.close(); return }
      db.onversionchange = () => { db.close(); connection = null }
      resolve(db)
    }
  })
  return connection
}

export const requestResult = request => new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error) })
export const completedTransaction = transaction => new Promise((resolve, reject) => {
  transaction.oncomplete = resolve
  transaction.onabort = () => reject(transaction.error ?? new Error('La transacción de guardado fue cancelada.'))
  transaction.onerror = () => reject(transaction.error ?? new Error('No se pudo completar la transacción.'))
})

export async function loadLocalData() {
  const db = await openDatabase()
  const transaction = db.transaction(stores, 'readonly')
  const done = completedTransaction(transaction)
  const keys = ['profile', 'clinical', 'consumption', 'onboarding', 'metadata']
  const values = await Promise.all([...keys.map(key => requestResult(transaction.objectStore(key).get('current'))), requestResult(transaction.objectStore('referencePeriods').getAll()), requestResult(transaction.objectStore('dailyRecords').getAll()), requestResult(transaction.objectStore('favoriteTips').getAll()), requestResult(transaction.objectStore('preferences').get('current')), requestResult(transaction.objectStore('achievements').getAll()), requestResult(transaction.objectStore('notifications').getAll()), requestResult(transaction.objectStore('metadata').get('achievementEvidence')), requestResult(transaction.objectStore('metadata').get('guided-tours')), requestResult(transaction.objectStore('episodes').getAll()), done])
  const [profile, clinical, consumption, onboarding, metadata, periods, records, favorites, preferences, achievements, notifications, evidence, tours, episodes] = values
  return {
    snapshot: onboarding ? { schemaVersion: 1, profile: profile?.value, clinical: clinical?.value, consumption: consumption?.value, onboarding: onboarding.value } : null,
    metadata: metadata?.value ?? null, periods, records, episodes, favorites: favorites.map(item => item.id), preferences: preferences?.value, achievements, notifications, achievementEvidence: evidence?.value, tours: tours?.value ?? {},
  }
}

export async function saveGuidedTour(tour, status) {
  let record = createTourRecord(tour, status)
  const db = await openDatabase(), transaction = db.transaction('metadata', 'readwrite')
  const done = completedTransaction(transaction), store = transaction.objectStore('metadata')
  const request = store.get('guided-tours')
  request.onsuccess = () => {
    const previous = request.result?.value?.[tourKey(tour)]
    // Replaying a finished tour must not make it eligible for automatic replay
    // if the app is closed halfway through that manual session.
    if (status === 'in-progress' && ['completed', 'skipped'].includes(previous?.status)) { record = previous; return }
    try { store.put({ id: 'guided-tours', value: { ...request.result?.value, [tourKey(tour)]: record } }) }
    catch { transaction.abort() }
  }
  await done
  return record
}

export async function saveOnboardingData(snapshot, metadata, periods) {
  const db = await openDatabase()
  const transaction = db.transaction(['profile', 'clinical', 'consumption', 'onboarding', 'metadata', 'referencePeriods', 'walletClaims', 'walletTransactions'], 'readwrite')
  const done = completedTransaction(transaction)
  const rewards = [], previous = transaction.objectStore('onboarding').get('current')
  previous.onsuccess = () => {
    if (snapshot.onboarding?.completed === true && previous.result?.value?.completed !== true) rewardInTransaction(transaction, 'onboarding', 'reward:onboarding', entry => rewards.push(entry))
  }
  for (const key of ['profile', 'clinical', 'consumption', 'onboarding']) transaction.objectStore(key).put({ id: 'current', value: snapshot[key] })
  transaction.objectStore('metadata').put({ id: 'current', value: metadata })
  // Los períodos existentes son inmutables; no se reescriben al guardar el perfil.
  for (const period of periods) {
    const store = transaction.objectStore('referencePeriods')
    const request = store.get(period.id)
    request.onsuccess = () => { if (!request.result) store.add(period) }
  }
  await done
  return rewards
}

export async function saveDailyRecord(record) {
  const db = await openDatabase()
  const transaction = db.transaction(['dailyRecords', 'referencePeriods', 'metadata', 'walletClaims', 'walletTransactions'], 'readwrite')
  const done = completedTransaction(transaction)
  const recordsStore = transaction.objectStore('dailyRecords')
  // Read and compare inside the write transaction: queued saves and other tabs
  // always compare against the actual persisted value, never a React snapshot.
  const recordsRequest = recordsStore.getAll()
  const periodsRequest = transaction.objectStore('referencePeriods').getAll()
  const metadataRequest = transaction.objectStore('metadata').get('current')
  let increase = null
  const rewards = []
  metadataRequest.onsuccess = () => {
    const records = recordsRequest.result
    const periods = periodsRequest.result
    const start = metadataRequest.result?.value?.trackingStartedOn
    const today = serializeDateOnly(new Date())
    const before = reductionStreak(records, periods, start, today).count
    const after = reductionStreak([...records.filter(item => item.date !== record.date), record], periods, start, today).count
    recordsStore.put(record)
    if (isConfirmedRecord(record, start, today)) rewardInTransaction(transaction, 'first-consumption-log', 'reward:first-consumption-log', entry => rewards.push(entry))
    if (after > before) increase = { key: crypto.randomUUID(), count: after }
  }
  await done
  return { increase, rewards }
}

export async function saveFavoriteTip(id, selected) {
  const db = await openDatabase()
  const transaction = db.transaction('favoriteTips', 'readwrite')
  const done = completedTransaction(transaction)
  const store = transaction.objectStore('favoriteTips')
  if (selected) store.put({ id })
  else store.delete(id)
  await done
}

export async function savePreferences(value) {
  const db = await openDatabase()
  const transaction = db.transaction('preferences', 'readwrite')
  const done = completedTransaction(transaction)
  transaction.objectStore('preferences').put({ id: 'current', value })
  await done
}

export async function clearSinumoTestData() {
  if (!import.meta.env.DEV) throw new Error('El restablecimiento de prueba solo está disponible en desarrollo.')
  const db = await openDatabase()
  // Una única transacción atómica en nuestra base; no se enumeran ni eliminan otras bases.
  const transaction = db.transaction(stores, 'readwrite')
  const done = completedTransaction(transaction)
  try {
    for (const name of stores) transaction.objectStore(name).clear()
    await done
  } catch (error) {
    // Un fallo síncrono a mitad del bucle tampoco debe confirmar un borrado parcial.
    try { transaction.abort() } catch { /* Puede estar ya abortada. */ }
    await done.catch(() => {})
    throw error
  }
}

// All deduplication checks and writes share a readwrite transaction, including across tabs.
export async function unlockAchievement(achievementId, unlockedAt = new Date().toISOString(), { dateKind = 'obtained' } = {}) {
  const definition = achievementDefinitions.find(item => item.id === achievementId)
  if (!definition) throw new Error('Logro desconocido.')
  const db = await openDatabase()
  const transaction = db.transaction(['achievements', 'notifications', 'notificationEvents'], 'readwrite')
  const done = completedTransaction(transaction)
  let result = null
  const store = transaction.objectStore('achievements')
  const request = store.get(achievementId)
  request.onsuccess = () => {
    if (request.result) return
    const achievement = { id: achievementId, achievementId, unlockedAt, unlocked: true, dateKind, occurredAt: dateKind === 'obtained' ? unlockedAt : null, recognizedAt: new Date().toISOString() }
    const eventKey = `achievement:${achievementId}`
    const notification = { id: eventKey, eventKey, type: 'achievement', achievementId, title: definition.title, message: definition.description, createdAt: new Date().toISOString(), readAt: null }
    store.add(achievement)
    addNotificationEvent(transaction, notification)
    result = { achievement, notification }
  }
  await done
  return result
}

export async function saveTipOpenedEvidence(tipId) {
  const db = await openDatabase()
  const transaction = db.transaction('metadata', 'readwrite')
  const done = completedTransaction(transaction)
  const store = transaction.objectStore('metadata'), request = store.get('achievementEvidence')
  request.onsuccess = () => {
    if (!request.result?.value?.firstTipOpenedAt) store.put({ id: 'achievementEvidence', value: { firstTipId: tipId, firstTipOpenedAt: new Date().toISOString() } })
  }
  await done
}

export async function markNotificationRead(id) {
  const db = await openDatabase()
  const transaction = db.transaction('notifications', 'readwrite')
  const done = completedTransaction(transaction)
  const store = transaction.objectStore('notifications'), request = store.get(id)
  request.onsuccess = () => { if (request.result && !request.result.readAt) store.put({ ...request.result, readAt: new Date().toISOString() }) }
  await done
}

export async function clearNotifications() {
  const db = await openDatabase()
  const transaction = db.transaction('notifications', 'readwrite')
  const done = completedTransaction(transaction)
  transaction.objectStore('notifications').clear()
  await done
}

function addNotificationEvent(transaction, notification) {
  const events = transaction.objectStore('notificationEvents')
  const request = events.get(notification.eventKey)
  request.onsuccess = () => {
    if (request.result) return
    transaction.objectStore('notifications').put(notification)
    events.add({ id: notification.eventKey })
  }
}

// Entry point for future internal module/activity events. No rules or network calls.
export async function createInternalNotification({ eventKey, type, title, message, achievementId }) {
  if (!eventKey || !type || !title || !message) throw new Error('Notificación incompleta.')
  const notification = { id: eventKey, eventKey, type, title, message, achievementId, createdAt: new Date().toISOString(), readAt: null }
  const db = await openDatabase()
  const transaction = db.transaction(['notifications', 'notificationEvents'], 'readwrite')
  const done = completedTransaction(transaction)
  addNotificationEvent(transaction, notification)
  await done
}

// Only the profile store is touched; other user records remain intact.
export async function saveTrustedContact(contact) {
  const db = await openDatabase()
  const transaction = db.transaction('profile', 'readwrite'), done = completedTransaction(transaction)
  const store = transaction.objectStore('profile'), request = store.get('current')
  request.onsuccess = () => {
    try { store.put({ id: 'current', value: { ...request.result?.value, trustedContact: contact } }) }
    catch { transaction.abort() }
  }
  await done
}
