export const DATABASE_NAME = 'sinumo-local'
export const DATABASE_VERSION = 3
const stores = ['profile', 'clinical', 'consumption', 'referencePeriods', 'dailyRecords', 'episodes', 'onboarding', 'metadata', 'favoriteTips', 'preferences']
let connection

function openDatabase() {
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

const requestResult = request => new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error) })
const completedTransaction = transaction => new Promise((resolve, reject) => {
  transaction.oncomplete = resolve
  transaction.onabort = () => reject(transaction.error ?? new Error('La transacción de guardado fue cancelada.'))
  transaction.onerror = () => reject(transaction.error ?? new Error('No se pudo completar la transacción.'))
})

export async function loadLocalData() {
  const db = await openDatabase()
  const transaction = db.transaction(stores, 'readonly')
  const done = completedTransaction(transaction)
  const keys = ['profile', 'clinical', 'consumption', 'onboarding', 'metadata']
  const values = await Promise.all([...keys.map(key => requestResult(transaction.objectStore(key).get('current'))), requestResult(transaction.objectStore('referencePeriods').getAll()), requestResult(transaction.objectStore('dailyRecords').getAll()), requestResult(transaction.objectStore('favoriteTips').getAll()), requestResult(transaction.objectStore('preferences').get('current')), done])
  const [profile, clinical, consumption, onboarding, metadata, periods, records, favorites, preferences] = values
  return {
    snapshot: onboarding ? { schemaVersion: 1, profile: profile?.value, clinical: clinical?.value, consumption: consumption?.value, onboarding: onboarding.value } : null,
    metadata: metadata?.value ?? null, periods, records, favorites: favorites.map(item => item.id), preferences: preferences?.value,
  }
}

export async function saveOnboardingData(snapshot, metadata, periods) {
  const db = await openDatabase()
  const transaction = db.transaction(['profile', 'clinical', 'consumption', 'onboarding', 'metadata', 'referencePeriods'], 'readwrite')
  const done = completedTransaction(transaction)
  for (const key of ['profile', 'clinical', 'consumption', 'onboarding']) transaction.objectStore(key).put({ id: 'current', value: snapshot[key] })
  transaction.objectStore('metadata').put({ id: 'current', value: metadata })
  // Los períodos existentes son inmutables; no se reescriben al guardar el perfil.
  for (const period of periods) {
    const store = transaction.objectStore('referencePeriods')
    const request = store.get(period.id)
    request.onsuccess = () => { if (!request.result) store.add(period) }
  }
  await done
}

export async function saveDailyRecord(record) {
  const db = await openDatabase()
  const transaction = db.transaction('dailyRecords', 'readwrite')
  const done = completedTransaction(transaction)
  transaction.objectStore('dailyRecords').put(record)
  await done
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
