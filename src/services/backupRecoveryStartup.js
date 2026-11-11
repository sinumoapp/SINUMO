import { openDatabase, requestResult, completedTransaction } from './indexedDb.js'

// The crypto/validation code is loaded at startup only for an interrupted
// operation. Normal launches load it when Settings opens its backup section.
let recovery=null
export function recoverIfNeeded() {
  // StrictMode/retries can mount two loaders; they must share one recovery.
  if(!recovery)recovery=checkRecovery().finally(()=>{recovery=null})
  return recovery
}
async function checkRecovery() {
  const db=await openDatabase(),tx=db.transaction('metadata'),done=completedTransaction(tx)
  const journal=await requestResult(tx.objectStore('metadata').get('backup-restore-journal'));await done
  if(journal)await (await import('./backupStorage.js')).recoverInterruptedBackup()
}
