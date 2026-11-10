export const GARDEN_KEY = 'sinumo.motives-garden.v1'
export const WATER_INTERVAL = 24 * 60 * 60 * 1000
export const GROWTH_LABELS = ['Semilla', 'Brote joven', 'Planta en desarrollo', 'Flor joven', 'Flor plena']
const validDate=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))
export function needsWater(plant,now=Date.now()){return plant.firstWaterPending===true||plant.lastWateredAt===null||now-Date.parse(plant.lastWateredAt)>=WATER_INTERVAL}
export function normalizeGarden(value,now=Date.now()){
  if(value===null)return {version:2,plants:[]}
  if(![1,2].includes(value?.version)||!Array.isArray(value.plants))throw new Error('No pudimos leer tu jardín. Tus datos se conservan; vuelve a intentarlo.')
  const ids=new Set(),positions=new Set(),legacy=value.version===1
  const plants=value.plants.map(plant=>{
    if(!plant||typeof plant.id!=='string'||!plant.id||ids.has(plant.id)||typeof plant.text!=='string'||!plant.text.trim()||plant.text.length>240||!Number.isInteger(plant.stage)||plant.stage<0||plant.stage>(legacy?3:4)||!validDate(plant.createdAt)||!(validDate(plant.lastWateredAt)||(!legacy&&plant.lastWateredAt===null))||!Number.isSafeInteger(plant.position)||plant.position<0||positions.has(plant.position))throw new Error('No pudimos leer todas tus plantas. Tus datos se conservan; vuelve a intentarlo.')
    ids.add(plant.id);positions.add(plant.position)
    const normalized={...plant,text:plant.text.trim(),stage:legacy?plant.stage+1:plant.stage,firstWaterPending:legacy?plant.stage===0:plant.firstWaterPending===true,species:plant.species||'sinumo-flower',variant:Number.isInteger(plant.variant)&&plant.variant>=0&&plant.variant<4?plant.variant:plant.position%4}
    return {...normalized,needsWater:needsWater(normalized,now)}
  })
  return {...value,version:2,plants}
}
export function changeGarden(garden,action,now=Date.now(),idFactory=()=>crypto.randomUUID()){
  if(action.type==='add'){
    const text=String(action.text??'').trim()
    if(!text||text.length>240)throw new Error('Escribe un motivo de hasta 240 caracteres.')
    const occupied=new Set(garden.plants.map(plant=>plant.position));let position=0
    while(occupied.has(position))position++
    return {...garden,plants:[...garden.plants,{id:idFactory(),text,stage:0,createdAt:new Date(now).toISOString(),lastWateredAt:null,firstWaterPending:true,position,species:'sinumo-flower',variant:position%4,needsWater:true}]}
  }
  const plant=garden.plants.find(item=>item.id===action.id)
  if(!plant)throw new Error('No encontramos ese motivo. Vuelve a abrir el jardín.')
  if(action.type==='delete')return {...garden,plants:garden.plants.filter(item=>item.id!==plant.id)}
  let changes
  if(action.type==='edit'){
    const text=String(action.text??'').trim()
    if(!text||text.length>240)throw new Error('Escribe un motivo de hasta 240 caracteres.')
    changes={text}
  }
  if(action.type==='move'){
    const limit=Math.max(9,Math.ceil((Math.max(...garden.plants.map(p=>p.position))+1)/3)*3)
    if(!Number.isSafeInteger(action.position)||action.position<0||action.position>=limit||garden.plants.some(item=>item.id!==plant.id&&item.position===action.position))throw new Error('Ese espacio no está disponible. Tu flor conserva su lugar.')
    if(action.position===plant.position)return garden
    changes={position:action.position}
  }
  if(action.type==='water'&&needsWater(plant,now))changes={stage:Math.min(4,plant.stage+1),lastWateredAt:new Date(now).toISOString(),firstWaterPending:false,needsWater:false}
  if(!changes)return garden
  return {...garden,plants:garden.plants.map(item=>item.id===plant.id?{...item,...changes}:item)}
}
