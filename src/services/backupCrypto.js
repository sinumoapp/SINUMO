import { BACKUP_LIMITS, migrateBackupPayload, validateBackupPayload } from '../state/backupSchema.js'

export const BACKUP_CRYPTO = Object.freeze({ iterations: 600000, maxIterations: 1200000, saltBytes: 16, ivBytes: 12 })
const encoder = new TextEncoder(), decoder = new TextDecoder('utf-8', { fatal: true })
const invalid = () => { throw new Error('El archivo no es un respaldo SINUMO compatible o está dañado.') }
const exact = (value, fields) => value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === fields.length && fields.every(key=>Object.hasOwn(value,key))
export function passwordError(password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) return 'Usa entre 12 y 128 caracteres. Una frase de varias palabras es una buena opción.'
  if (new Set(password.toLowerCase()).size < 6 || /^\d+$/.test(password) || /password|contrase[nñ]a|qwerty|123456|abcdefghijkl|sinumo/i.test(password)) return 'Elige una contraseña menos predecible, con varias palabras o combinando letras, números y símbolos.'
  if (password.length < 20 && !/[\d\s\W_]/u.test(password)) return 'Combina varias palabras, números o símbolos.'
  return ''
}
function cryptoApi() {
  if (!globalThis.crypto?.subtle) throw new Error('Este navegador necesita una conexión segura y soporte de archivos protegidos.')
  return globalThis.crypto
}
export function bytesToBase64(bytes) {
  let binary=''
  for (let offset=0;offset<bytes.length;offset+=8192) binary+=String.fromCharCode(...bytes.subarray(offset,offset+8192))
  return btoa(binary)
}
function base64ToBytes(value, max) {
  if (typeof value !== 'string' || value.length > max*1.34+8 || value.length%4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) invalid()
  try { const binary=atob(value);if(binary.length>max)invalid();return Uint8Array.from(binary,c=>c.charCodeAt(0)) } catch { invalid() }
}
async function derive(password, header) {
  const api=cryptoApi(), material=await api.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey'])
  return api.subtle.deriveKey({ name:'PBKDF2',hash:'SHA-256',salt:base64ToBytes(header.salt,16),iterations:header.iterations },material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
const aad = header => encoder.encode(JSON.stringify({ format:'SINUMO_BACKUP',version:1,crypto:header }))
export async function encryptBackup(payload,password) {
  const error=passwordError(password);if(error)throw new Error(error)
  validateBackupPayload(payload)
  const api=cryptoApi(), plain=encoder.encode(JSON.stringify(payload))
  if(plain.length>BACKUP_LIMITS.plain)throw new Error('Los datos superan el tamaño admitido para esta versión del respaldo.')
  const header={ cipher:'AES-GCM',keyBits:256,tagBits:128,kdf:'PBKDF2',hash:'SHA-256',iterations:BACKUP_CRYPTO.iterations,salt:bytesToBase64(api.getRandomValues(new Uint8Array(16))),iv:bytesToBase64(api.getRandomValues(new Uint8Array(12))) }
  try {
    const key=await derive(password,header)
    const encrypted=await api.subtle.encrypt({name:'AES-GCM',iv:base64ToBytes(header.iv,12),tagLength:128,additionalData:aad(header)},key,plain)
    return JSON.stringify({format:'SINUMO_BACKUP',version:1,crypto:header,ciphertext:bytesToBase64(new Uint8Array(encrypted))})
  } catch { throw new Error('No se pudo proteger el archivo. Tus datos actuales no han cambiado.') }
  finally { plain.fill(0) }
}
export function parseBackupContainer(text) {
  if(typeof text!=='string'||encoder.encode(text).length>BACKUP_LIMITS.file)throw new Error('El archivo supera el límite de 16 MB.')
  let container
  try { container=JSON.parse(text) } catch { invalid() }
  if(!exact(container,['format','version','crypto','ciphertext'])||container.format!=='SINUMO_BACKUP'||container.version!==1)invalid()
  const h=container.crypto
  if(!exact(h,['cipher','keyBits','tagBits','kdf','hash','iterations','salt','iv'])||h.cipher!=='AES-GCM'||h.keyBits!==256||h.tagBits!==128||h.kdf!=='PBKDF2'||h.hash!=='SHA-256'||!Number.isSafeInteger(h.iterations)||h.iterations<600000||h.iterations>BACKUP_CRYPTO.maxIterations)invalid()
  if(base64ToBytes(h.salt,16).length!==16||base64ToBytes(h.iv,12).length!==12)invalid()
  const cipher=base64ToBytes(container.ciphertext,BACKUP_LIMITS.plain+16)
  if(cipher.length<16)invalid()
  return {container,cipher}
}
export async function decryptBackup(text,password) {
  if(typeof password!=='string'||!password.length||password.length>128)throw new Error('Introduce la contraseña del respaldo.')
  const {container,cipher}=parseBackupContainer(text), api=cryptoApi()
  let plain
  try {
    const key=await derive(password,container.crypto)
    plain=new Uint8Array(await api.subtle.decrypt({name:'AES-GCM',iv:base64ToBytes(container.crypto.iv,12),tagLength:128,additionalData:aad(container.crypto)},key,cipher))
  } catch { throw new Error('No se pudo desbloquear el respaldo. Revisa la contraseña; el archivo también podría estar dañado.') }
  try { return migrateBackupPayload(JSON.parse(decoder.decode(plain))) }
  catch { throw new Error('El contenido del respaldo no es compatible o no supera la validación. Tus datos no han cambiado.') }
  finally { plain.fill(0) }
}

// Internal rollback copy: a different random non-extractable key per operation.
// The structured-cloned CryptoKey stays in IndexedDB, never in exported files.
export async function sealRecovery(value) {
  const api=cryptoApi(),key=await api.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']),iv=api.getRandomValues(new Uint8Array(12))
  const plain=encoder.encode(JSON.stringify(value))
  try { return {key,iv,ciphertext:await api.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode('SINUMO_RECOVERY_V1')},key,plain)} } finally { plain.fill(0) }
}
export async function openRecovery(sealed) {
  const plain=new Uint8Array(await cryptoApi().subtle.decrypt({name:'AES-GCM',iv:sealed.iv,additionalData:encoder.encode('SINUMO_RECOVERY_V1')},sealed.key,sealed.ciphertext))
  try { return JSON.parse(decoder.decode(plain)) } finally { plain.fill(0) }
}
