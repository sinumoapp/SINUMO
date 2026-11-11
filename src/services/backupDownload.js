import { serializeDateOnly } from '../utils/dateOnly.js'

export const backupFilename = (date=new Date()) => `SINUMO_respaldo_${serializeDateOnly(date)}.sinumo`
// Ask for the handle on the initial click, before async crypto consumes the
// browser's transient activation. A cancelled picker never starts encryption.
export async function chooseBackupDestination() {
  if(!window.showSaveFilePicker)return null
  try { return await window.showSaveFilePicker({suggestedName:backupFilename(),types:[{description:'Respaldo SINUMO',accept:{'application/octet-stream':['.sinumo']}}]}) }
  catch(error) { if(error.name==='AbortError')return false;throw new Error('No se pudo abrir el destino del archivo. Vuelve a intentarlo.',{cause:error}) }
}
export async function deliverBackup(text,handle=null) {
  const blob=new Blob([text],{type:'application/octet-stream'})
  if(handle) {
    let stream
    try { stream=await handle.createWritable();await stream.write(blob);await stream.close();return 'El archivo se entregó al destino elegido. Conserva el archivo y su contraseña.' }
    catch { await stream?.abort().catch(()=>{});throw new Error('No se pudo entregar el archivo. Tus datos actuales no han cambiado.') }
  }
  const url=URL.createObjectURL(blob),link=document.createElement('a')
  try {
    link.href=url;link.download=backupFilename();link.hidden=true;document.body.append(link);link.click()
    return 'Se solicitó la descarga. Comprueba que recibiste el archivo y conserva su contraseña; el navegador no confirma dónde quedó guardado.'
  } finally { link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000) }
}
