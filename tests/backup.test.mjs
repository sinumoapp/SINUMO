import test from 'node:test'
import assert from 'node:assert/strict'
import { backupFixture } from './backup-fixture.mjs'
import { encryptBackup, decryptBackup, passwordError, sealRecovery, openRecovery } from '../src/services/backupCrypto.js'
import { validateBackupPayload, backupSummary, BACKUP_LIMITS } from '../src/state/backupSchema.js'
import { walletBalance } from '../src/state/numonedaWallet.js'
const password='Tres montañas azules! 42',fixture=backupFixture()
let encrypted
test('AES-GCM roundtrip preserves original dates/types, contact, garden, wallet, inventory and education',async()=>{
  encrypted=await encryptBackup(fixture,password)
  const result=await decryptBackup(encrypted,password)
  assert.deepEqual(result,fixture)
  assert.equal(walletBalance(result.stores.walletTransactions),35)
  for(const secret of ['Un motivo privado','Contacto de prueba','+56912345678','Perfil de prueba','2026-02-03'])assert.equal(encrypted.includes(secret),false)
  const again=JSON.parse(await encryptBackup(fixture,password)),original=JSON.parse(encrypted)
  assert.notEqual(again.crypto.iv,original.crypto.iv);assert.notEqual(again.crypto.salt,original.crypto.salt)
  assert.deepEqual(backupSummary(result),{createdAt:fixture.createdAt,formatVersion:1,records:1,motives:1,education:1,profile:true,inventory:1})
})
test('wrong password, altered ciphertext, authenticated header, corrupt/future/oversized containers are rejected',async()=>{
  encrypted??=await encryptBackup(fixture,password)
  await assert.rejects(decryptBackup(encrypted,'Contraseña equivocada 9123'),/desbloquear/)
  for(const mutate of [c=>{c.ciphertext=(c.ciphertext[0]==='A'?'B':'A')+c.ciphertext.slice(1)},c=>{c.crypto.iterations=600001}]){
    const value=JSON.parse(encrypted);mutate(value);await assert.rejects(decryptBackup(JSON.stringify(value),password),/desbloquear/)
  }
  await assert.rejects(decryptBackup('{incompleto',password),/compatible|dañado/)
  const future=JSON.parse(encrypted);future.version=999;await assert.rejects(decryptBackup(JSON.stringify(future),password),/compatible/)
  const huge=JSON.parse(encrypted);huge.crypto.iterations=999999999;await assert.rejects(decryptBackup(JSON.stringify(huge),password),/compatible/)
  await assert.rejects(decryptBackup(' '.repeat(BACKUP_LIMITS.file+1),password),/16 MB/)
})
test('strong password policy rejects empty, PIN, repeats and predictable phrases',()=>{
  for(const value of ['', '1234','1234567890123456','aaaaaaaaaaaaaaaaaaaa','password123456!'])assert.ok(passwordError(value))
  assert.equal(passwordError(password),'')
})
test('validation rejects malformed structures, duplicate keys, references, DEV, versions and inconsistent ledgers',()=>{
  for(const mutate of [
    p=>{p.schemaVersion=2},p=>{p.databaseVersion=999},p=>{p.stores.profile[0].value.trustedContact.phone='tel:+56;bad'},
    p=>{p.stores.dailyRecords.push(p.stores.dailyRecords[0])},p=>{p.stores.dailyRecords[0].date='2026-02-31'},
    p=>{p.stores.dailyRecords[0].referenceId='missing'},p=>{p.stores.dailyRecords[0].total='2'},
    p=>{p.stores.dailyRecords[0].developmentOnly=true},p=>{p.stores.simulation=[]},
    p=>{p.stores.walletClaims=p.stores.walletClaims.filter(c=>c.id!=='reward:first-motive')},
    p=>{p.stores.walletTransactions[0].amount=5000},p=>{p.stores.walletTransactions[1].amount=99999;p.stores.walletPurchases[0].price=99999},
    p=>{p.stores.walletInventory[0].id='unknown'},p=>{p.garden.plants[0].stage=6},p=>{p.garden.plants[0].position=Number.MAX_SAFE_INTEGER},
    p=>{p.stores.clinical[0].value.results.fagerstrom={score:3,classification:{bad:'value'}}},
    p=>{p.stores.metadata.push({id:'dev-lab',value:{}})},p=>{p.stores.profile[0].value.password='should-never-be-exported'},
    p=>{p.stores.walletTransactions[0].id='reward:simulated'}
  ]) { const value=structuredClone(fixture);mutate(value);assert.throws(()=>validateBackupPayload(value)) }
  const proto=JSON.parse(JSON.stringify(fixture).replace('"nickname":','"__proto__":{},"nickname":'));assert.throws(()=>validateBackupPayload(proto))
  assert.deepEqual(fixture,backupFixture())
})
test('internal recovery uses a new non-extractable key and authenticated ciphertext',async()=>{
  const sealed=await sealRecovery({payload:fixture,raw:JSON.stringify(fixture.garden)})
  assert.equal(sealed.key.extractable,false)
  await assert.rejects(crypto.subtle.exportKey('raw',sealed.key))
  assert.deepEqual((await openRecovery(sealed)).payload,fixture)
  const bytes=new Uint8Array(sealed.ciphertext);bytes[0]^=1
  await assert.rejects(openRecovery({...sealed,ciphertext:bytes.buffer}))
})
