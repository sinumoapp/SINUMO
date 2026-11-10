export const PIXEL_TILE_WIDTH=960
export const PIXEL_SLOTS=[270,480,690]
export function pixelPlantPosition(position){
  const tile=Math.floor(position/PIXEL_SLOTS.length),local=PIXEL_SLOTS[position%PIXEL_SLOTS.length]
  return {x:tile*PIXEL_TILE_WIDTH+local,bottom:(176-(local>=450&&local<720?134:128))*3}
}
export function pixelWorldWidth(plants){
  const last=plants.reduce((max,plant)=>Math.max(max,plant.position),0)
  return Math.max(3,Math.floor(last/PIXEL_SLOTS.length)+1)*PIXEL_TILE_WIDTH
}
export function nearestPlantingSlot(x,plants,id,width){
  const occupied=new Set(plants.filter(p=>p.id!==id).map(p=>p.position))
  let best=null,distance=Infinity
  for(let position=0;position<width/PIXEL_TILE_WIDTH*PIXEL_SLOTS.length;position++){
    if(occupied.has(position))continue
    const delta=Math.abs(pixelPlantPosition(position).x-x)
    if(delta<distance){best=position;distance=delta}
  }
  return distance<=140?best:null
}
