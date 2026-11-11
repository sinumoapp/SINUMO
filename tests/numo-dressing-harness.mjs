import { createElement, useState } from 'react'
import { createRoot } from 'react-dom/client'
import NumoCorner from '../src/components/numo/NumoCorner.jsx'
import { numoCosmetics } from '../src/data/numoCosmetics.js'
// Technical UI contract fixture: no application service or IndexedDB calls.
export function mountDressingFixture(host) {
 const additions=[['test-owned-hat','hat',10],['test-new-accessory','accessory',20],['test-preview-costume','costume',30]].map(([id,category,price])=>({id,category,price,name:'Recurso técnico '+category,assetUrl:'/src/assets/images/racha-flame.svg',assetReady:true,available:true}))
 numoCosmetics.push(...additions)
 const calls=[],model={wallet:null},root=createRoot(host)
 function Fixture(){
  const [wallet,setWallet]=useState({balance:100,inventory:[{id:'test-owned-hat',equipped:true}],transactions:[],purchases:[]})
  model.wallet=wallet
  const purchase=async id=>{calls.push({type:'purchase',id});await new Promise(resolve=>setTimeout(resolve,40));setWallet(old=>({...old,balance:old.balance-20,inventory:[...old.inventory,{id,equipped:false}]}))}
  const equip=async(id,equipped)=>{calls.push({type:'equip',id,equipped});setWallet(old=>({...old,inventory:old.inventory.map(row=>row.id===id?{...row,equipped}:row)}))}
  return createElement(NumoCorner,{wallet,onPurchase:purchase,onEquip:equip,onBack:()=>{}})
 }
 root.render(createElement(Fixture))
 return{calls,model,unmount:()=>{root.unmount();for(const item of additions)numoCosmetics.splice(numoCosmetics.indexOf(item),1)}}
}
