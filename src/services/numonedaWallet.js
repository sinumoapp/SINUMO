import { openDatabase, requestResult, completedTransaction } from './indexedDb.js'
import { walletBalance, rewardInTransaction } from '../state/numonedaWallet.js'
import { isConfirmedRecord } from '../state/tracking.js'
import { serializeDateOnly } from '../utils/dateOnly.js'
import { numoCosmetics, usableCosmetic, cosmeticConflicts } from '../data/numoCosmetics.js'
import { getEducationalContent, learningPath } from '../data/modules.js'
import { educationalMediaUrl } from '../utils/educationalMedia.js'
import { readGarden } from './motivesGarden.js'

export async function loadWallet() {
  const db = await openDatabase(), tx = db.transaction(['walletTransactions', 'walletInventory', 'walletPurchases', 'educationProgress'])
  const done = completedTransaction(tx)
  const [transactions, inventory, purchases, educationProgress] = await Promise.all(['walletTransactions', 'walletInventory', 'walletPurchases', 'educationProgress'].map(name => requestResult(tx.objectStore(name).getAll())))
  await done
  return { balance: walletBalance(transactions), transactions, inventory, purchases, educationProgress }
}

// Baseline existing evidence once, with zero retrospective credits. No records
// are deleted or rewritten. Unknown garden storage is conservatively excluded.
export async function initializeWallet(hasMotives) {
  const db = await openDatabase(), tx = db.transaction(['walletClaims', 'onboarding', 'dailyRecords'], 'readwrite'), done = completedTransaction(tx)
  const claims = tx.objectStore('walletClaims'), onboarding = tx.objectStore('onboarding').get('current'), records = tx.objectStore('dailyRecords').getAll(), policy = claims.get('policy:v1')
  policy.onsuccess = () => {
    if (policy.result) return
    const createdAt = new Date().toISOString(), today = serializeDateOnly(new Date())
    const historical = [
      ['onboarding', onboarding.result?.value?.completed === true],
      ['first-consumption-log', records.result.some(record => isConfirmedRecord(record, record.date, today))],
      ['first-motive', hasMotives !== false],
    ]
    try {
      for (const [id, occurred] of historical) if (occurred) claims.add({ id: `reward:${id}`, status: 'historical-no-credit', createdAt })
      claims.add({ id: 'policy:v1', status: 'initialized', policy: 'future-events-only', createdAt })
    } catch { tx.abort() }
  }
  await done
}

export async function rewardFirstMotive() {
  try { if (readGarden().plants.length === 0) return [] } catch { return [] }
  const db = await openDatabase(), tx = db.transaction(['walletClaims', 'walletTransactions'], 'readwrite'), done = completedTransaction(tx), rewards = []
  rewardInTransaction(tx, 'first-motive', 'reward:first-motive', entry => rewards.push(entry))
  await done
  return rewards
}

export async function purchaseCosmetic(id) {
  const item = numoCosmetics.find(entry => entry.id === id)
  if (!usableCosmetic(item)) throw new Error('Este artículo todavía no está disponible para comprar.')
  const db = await openDatabase(), tx = db.transaction(['walletTransactions', 'walletInventory', 'walletPurchases'], 'readwrite'), done = completedTransaction(tx)
  const entries = tx.objectStore('walletTransactions').getAll(), owned = tx.objectStore('walletInventory').get(id)
  let failure = null
  owned.onsuccess = () => {
    try {
      if (owned.result) return
      if (walletBalance(entries.result) < item.price) { failure = new Error('No tienes suficientes NUMONEDAS.'); tx.abort(); return }
      const createdAt = new Date().toISOString(), eventKey = `purchase:${id}`
      tx.objectStore('walletTransactions').add({ id: eventKey, type: 'spend', amount: item.price, source: id, concept: item.name, createdAt })
      tx.objectStore('walletPurchases').add({ id, transactionId: eventKey, price: item.price, createdAt })
      tx.objectStore('walletInventory').add({ id, acquiredAt: createdAt, equipped: false })
    } catch (error) { failure = error; tx.abort() }
  }
  await done.catch(error => { throw failure ?? error })
  return loadWallet()
}

export async function equipCosmetic(id, equipped = true) {
  const item = numoCosmetics.find(entry => entry.id === id)
  if (!usableCosmetic(item)) throw new Error('Este artículo todavía no se puede equipar.')
  const db = await openDatabase(), tx = db.transaction('walletInventory', 'readwrite'), done = completedTransaction(tx), store = tx.objectStore('walletInventory'), request = store.getAll()
  let failure = null
  request.onsuccess = () => {
    try {
      if (!request.result.some(entry => entry.id === id)) { failure = new Error('Primero debes adquirir el artículo.'); tx.abort(); return }
      for (const entry of request.result) {
        const other = numoCosmetics.find(value => value.id === entry.id)
        if (entry.id === id) store.put({ ...entry, equipped })
        else if (equipped && cosmeticConflicts[item.category].includes(other?.category)) store.put({ ...entry, equipped: false })
      }
    } catch (error) { failure = error; tx.abort() }
  }
  await done.catch(error => { throw failure ?? error })
  return loadWallet()
}

export async function completeEducationalContent(id, evidence) {
  const content = getEducationalContent(id), policy = content?.completionPolicy
  const hasContent = content?.type === 'video' ? Boolean(educationalMediaUrl(content.videoUrl)) : Boolean(content?.activityComponent)
  // No current content has a reviewed criterion. An ended event alone is NOT
  // sufficient evidence. This boundary is ready for a future reviewed policy.
  if (!hasContent || !content?.reviewed || content.availability !== 'available' || !policy?.id || policy.reviewed !== true || typeof policy.verify !== 'function' || !policy.verify(evidence)) throw new Error('Los criterios reales de finalización todavía no están definidos y revisados.')
  const db = await openDatabase(), tx = db.transaction(['educationProgress', 'walletClaims', 'walletTransactions'], 'readwrite'), done = completedTransaction(tx), store = tx.objectStore('educationProgress'), previous = store.getAll(), rewards = []
  previous.onsuccess = () => {
    try {
      const index = learningPath.findIndex(node => node.id === id)
      if (!learningPath.slice(0, index).every(node => previous.result.some(row => row.id === node.id && row.version === node.version))) { tx.abort(); return }
      if (previous.result.some(row => row.id === id && row.version === content.version)) return
      store.put({ id, version: content.version, policyId: policy.id, completedAt: new Date().toISOString() })
      rewardInTransaction(tx, content.kind === 'module' ? 'module' : 'activity', `reward:education:${id}`, entry => rewards.push(entry))
    } catch { tx.abort() }
  }
  await done
  return { rewards, wallet: await loadWallet() }
}
