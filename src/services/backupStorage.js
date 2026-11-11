import { openDatabase, completedTransaction, requestResult } from './indexedDb.js'
import { BACKUP_STORES, BACKUP_METADATA, validateBackupPayload } from '../state/backupSchema.js'
import { GARDEN_KEY, normalizeGarden } from '../state/motivesGarden.js'
import { sealRecovery, openRecovery } from './backupCrypto.js'
import { withExclusiveData } from './dataSession.js'
import { clearThemeCache } from './themeCache.js'

const JOURNAL='backup-restore-journal'
function writeTransaction(db,names) {
  const tx=db.transaction(names,'readwrite',{durability:'strict'})
  if(tx.durability!=='strict'){tx.abort();throw new Error('Este navegador no puede preparar una copia local con la durabilidad requerida. Crea un respaldo y utiliza un navegador compatible para reemplazar datos.')}
  return tx
}
const gardenRaw = () => localStorage.getItem(GARDEN_KEY)
function writeGarden(raw) {
  if(gardenRaw()===raw)return
  if(raw===null)localStorage.removeItem(GARDEN_KEY)
  else localStorage.setItem(GARDEN_KEY,raw)
  if(gardenRaw()!==raw)throw new Error('No se pudo verificar el jardín restaurado.')
}
export async function captureBackup() {
  const raw=gardenRaw(),db=await openDatabase(),tx=db.transaction(BACKUP_STORES,'readonly'),done=completedTransaction(tx)
  const rows=await Promise.all(BACKUP_STORES.map(name=>requestResult(tx.objectStore(name).getAll())))
  await done
  if(raw!==gardenRaw())throw new Error('El jardín cambió durante la lectura. Vuelve a crear el respaldo.')
  const stores=Object.fromEntries(BACKUP_STORES.map((name,i)=>[name,rows[i].filter(row=>!row.developmentOnly&&(name!=='metadata'||BACKUP_METADATA.includes(row.id)))]))
  const payload={schemaVersion:1,databaseVersion:5,createdAt:new Date().toISOString(),stores,garden:raw===null?null:normalizeGarden(JSON.parse(raw))}
  validateBackupPayload(payload)
  if(new TextEncoder().encode(JSON.stringify(payload)).length>10*1024*1024)throw new Error('Los datos actuales superan el tamaño admitido. No se realizará ningún reemplazo.')
  return {payload,raw}
}
async function readJournal() {
  const db=await openDatabase(),tx=db.transaction('metadata'),done=completedTransaction(tx)
  const value=await requestResult(tx.objectStore('metadata').get(JOURNAL));await done;return value
}
async function putJournal(value) {
  const db=await openDatabase(),tx=writeTransaction(db,'metadata'),done=completedTransaction(tx)
  tx.objectStore('metadata').put(value);await done
}
async function deleteJournal() {
  const db=await openDatabase(),tx=writeTransaction(db,'metadata'),done=completedTransaction(tx)
  tx.objectStore('metadata').delete(JOURNAL);await done
}
async function replaceStores(payload) {
  const db=await openDatabase(),tx=writeTransaction(db,BACKUP_STORES),done=completedTransaction(tx)
  try {
    for(const name of BACKUP_STORES) {
      const store=tx.objectStore(name)
      // Preserve internal recovery evidence and unrelated metadata.
      if(name==='metadata') for(const key of BACKUP_METADATA)store.delete(key)
      else store.clear()
      for(const row of payload.stores[name])store.put(row)
    }
  } catch { tx.abort() }
  await done
}
async function rollback(journal) {
  if(journal?.id!==JOURNAL||journal.version!==1)throw new Error('El diario de recuperación necesita una versión compatible de SINUMO.')
  const previous=await openRecovery(journal.sealed)
  validateBackupPayload(previous.payload)
  if(previous.raw!==null)normalizeGarden(JSON.parse(previous.raw))
  await replaceStores(previous.payload)
  writeGarden(previous.raw)
  await deleteJournal()
  clearThemeCache()
}
export async function recoverInterruptedBackup() {
  if(!await readJournal())return
  await withExclusiveData(async()=>{
    const journal=await readJournal()
    if(!journal)return
    try { await rollback(journal) }
    catch { throw new Error('Hay una recuperación pendiente. Los datos anteriores siguen en una copia protegida. Libera espacio, cierra otras pestañas y pulsa Reintentar lectura.') }
  })
}
export async function restoreBackup(payload) {
  // Validate again at the destructive boundary, not just during preview.
  validateBackupPayload(payload)
  return withExclusiveData(async()=>{
    if(await readJournal())throw new Error('Existe una recuperación pendiente. Recarga SINUMO antes de restaurar otro archivo.')
    const previous=await captureBackup()
    let journal
    // Nothing is replaced before this write AND its decrypted reread succeed.
    try {
      journal={id:JOURNAL,version:1,sealed:await sealRecovery(previous)}
      await putJournal(journal)
    } catch { throw new Error('No se pudo preparar una copia recuperable. No se reemplazaron tus datos actuales.') }
    let verified
    try {
      verified=await readJournal()
      if(JSON.stringify(await openRecovery(verified.sealed))!==JSON.stringify(previous))throw new Error('No se pudo comprobar la copia anterior.')
    } catch {
      // The original stores are untouched. Retain journal if removal fails.
      await deleteJournal()
      throw new Error('No se pudo preparar una copia recuperable. Tus datos actuales siguen intactos.')
    }
    try {
      await replaceStores(payload)
      writeGarden(payload.garden===null?null:JSON.stringify(payload.garden))
      const observed=(await captureBackup()).payload
      for(const name of BACKUP_STORES){
        const key=name==='dailyRecords'?'date':'id'
        const ordered=rows=>[...rows].sort((a,b)=>a[key].localeCompare(b[key]))
        if(JSON.stringify(ordered(observed.stores[name]))!==JSON.stringify(ordered(payload.stores[name])))throw new Error('No se pudo verificar la escritura.')
      }
      await deleteJournal() // Commit marker across the two storage systems.
      clearThemeCache()
      return true
    } catch {
      try { await rollback(verified) }
      catch {
        const error=new Error('La restauración se interrumpió. Conservamos una copia protegida de tus datos anteriores. Recarga para recuperar antes de continuar.')
        error.recoveryRequired=true;throw error
      }
      throw new Error('No se pudo restaurar. Se recuperaron tus datos anteriores.')
    }
  })
}
