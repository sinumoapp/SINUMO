import test from 'node:test'
import assert from 'node:assert/strict'
import { walletBalance } from '../src/state/numonedaWallet.js'
import { NUMONEDA_REWARDS, contentReward } from '../src/data/numonedaEconomy.js'
import { learningPath, learningModules } from '../src/data/modules.js'
import { numoCosmetics, usableCosmetic, cosmeticConflicts } from '../src/data/numoCosmetics.js'
import { educationalMediaUrl } from '../src/utils/educationalMedia.js'

test('three unchanged main IDs use video; six unchanged activity IDs never use video',()=>{
 assert.deepEqual(learningModules.map(node=>node.id),['medical','psychological','respiratory'])
 assert.equal(learningPath.length,9)
 assert.deepEqual(learningPath.map(node=>node.type),['video','activity','activity','video','activity','activity','video','activity','activity'])
 assert.ok(learningPath.every(node=>node.version===1&&!node.reviewed&&!node.completionPolicy&&node.availability==='pending'))
 assert.ok(learningModules.every(node=>node.videoUrl===null))
 assert.ok(learningPath.filter(node=>node.type==='activity').every(node=>node.activityComponent===null))
 assert.equal(learningPath.reduce((sum,node)=>sum+contentReward(node,'simulated').amount,0),240)
 assert.ok(learningPath.every(node=>contentReward(node,'simulated').granted===false))
})
test('wallet derives its balance from a valid ledger and never accepts negatives',()=>{
 assert.equal(walletBalance(),0)
 assert.equal(walletBalance([{type:'earn',amount:50},{type:'earn',amount:20},{type:'spend',amount:30}]),40)
 assert.throws(()=>walletBalance([{type:'spend',amount:1}]))
 for(const amount of [-1,0,1.5,NaN])assert.throws(()=>walletBalance([{type:'earn',amount}]))
 assert.deepEqual(Object.values(NUMONEDA_REWARDS).map(row=>row.amount),[50,20,20,15,50])
})
test('all placeholder cosmetics are unpurchasable; rules allow costume/accessory but not costume/hat',()=>{
 assert.ok(numoCosmetics.every(item=>!usableCosmetic(item)&&!item.assetUrl&&!item.available))
 assert.ok(!cosmeticConflicts.costume.includes('accessory'))
 assert.ok(cosmeticConflicts.costume.includes('hat'))
 assert.equal(usableCosmetic({available:true,assetReady:true,assetUrl:'javascript:alert(1)',price:100,category:'hat'}),false)
})
test('media URLs accept future hosted/local resources without adding personal data',()=>{
 for(const url of ['/videos/medical.mp4','https://example.org/medical.mp4','https://example.org/captions.vtt'])assert.equal(educationalMediaUrl(url),url)
 for(const url of [null,'','javascript:alert(1)','//untrusted.test/video.mp4','data:video/mp4,anything'])assert.equal(educationalMediaUrl(url),null)
})
