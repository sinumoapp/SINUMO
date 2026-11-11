import { NUMONEDA_REWARDS } from '../data/numonedaEconomy.js'

export function walletBalance(transactions = []) {
  let balance = 0
  for (const transaction of transactions) {
    if (!['earn', 'spend'].includes(transaction.type) || !Number.isSafeInteger(transaction.amount) || transaction.amount <= 0) throw new Error('El historial local de NUMONEDAS necesita revisión.')
    balance += transaction.type === 'earn' ? transaction.amount : -transaction.amount
  }
  if (!Number.isSafeInteger(balance) || balance < 0) throw new Error('El saldo local de NUMONEDAS necesita revisión.')
  return balance
}

// Called inside the SAME readwrite transaction as the verified source event.
export function rewardInTransaction(transaction, source, eventKey, onGranted = () => {}) {
  const reward = NUMONEDA_REWARDS[source]
  if (!reward) throw new Error('Recompensa desconocida.')
  const claims = transaction.objectStore('walletClaims'), policy = claims.get('policy:v1')
  policy.onsuccess = () => {
    if (!policy.result) return
    const request = claims.get(eventKey)
    request.onsuccess = () => {
      if (request.result) return
      const createdAt = new Date().toISOString()
      const entry = { id: eventKey, type: 'earn', amount: reward.amount, source, concept: reward.label, createdAt }
      try {
        claims.add({ id: eventKey, status: 'granted', createdAt })
        transaction.objectStore('walletTransactions').add(entry)
        onGranted(entry)
      } catch { transaction.abort() }
    }
  }
}
