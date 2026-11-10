import { useEffect,useRef } from 'react'
import { nearestPlantingSlot,pixelPlantPosition } from '../components/garden/pixelGardenLayout'

export default function useFlowerDrag(viewport,marker,plants,width,onMove,onError){
  const drag=useRef(null),frame=useRef(null),blocked=useRef(false),resetTimer=useRef(null)
  const cleanup=()=>{if(frame.current!==null)cancelAnimationFrame(frame.current);frame.current=null;if(marker.current)marker.current.style.setProperty('display','none')}
  useEffect(()=>()=>{if(frame.current!==null)cancelAnimationFrame(frame.current);clearTimeout(resetTimer.current)},[])
  const restore=state=>{state.element.removeAttribute('data-dragging');state.element.style.removeProperty('--drag-x');state.element.style.removeProperty('--drag-y')}
  const tick=()=>{
    const state=drag.current
    if(!state||!state.active||!state.element.isConnected){cleanup();return}
    const element=viewport.current,bounds=element.getBoundingClientRect()
    if(state.x<bounds.left+45)element.scrollBy({left:-7,behavior:'instant'})
    if(state.x>bounds.right-45)element.scrollBy({left:7,behavior:'instant'})
    const delta=state.x-state.startX+element.scrollLeft-state.scroll
    const targetX=state.origin.x+delta
    state.target=nearestPlantingSlot(targetX,state.plants,state.id,state.width)
    state.element.style.setProperty('--drag-x',`${delta}px`)
    state.element.style.setProperty('--drag-y',`${Math.max(-120,Math.min(70,state.y-state.startY))}px`)
    if(marker.current){const point=state.target===null?state.origin:pixelPlantPosition(state.target);marker.current.style.setProperty('display','block');marker.current.style.setProperty('left',`${point.x}px`);marker.current.style.setProperty('bottom',`${point.bottom-2}px`);marker.current.setAttribute('data-valid',String(state.target!==null))}
    frame.current=requestAnimationFrame(tick)
  }
  const begin=(event,plant)=>{
    if(!event.isPrimary||event.button!==0)return
    event.stopPropagation();blocked.current=false
    const element=event.currentTarget.closest('.pixel-motive')
    element.removeAttribute('data-replanted');clearTimeout(resetTimer.current)
    drag.current={id:plant.id,element,pointer:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,scroll:viewport.current.scrollLeft,origin:pixelPlantPosition(plant.position),position:plant.position,target:plant.position,active:false,plants,width}
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const move=event=>{
    const state=drag.current;if(!state||state.pointer!==event.pointerId)return
    event.stopPropagation();state.x=event.clientX;state.y=event.clientY
    if(!state.active&&Math.hypot(state.x-state.startX,state.y-state.startY)>8){state.active=true;blocked.current=true;state.element.setAttribute('data-dragging','true');frame.current=requestAnimationFrame(tick)}
  }
  const finish=(event,cancel=false)=>{
    const state=drag.current;if(!state||state.pointer!==event.pointerId)return
    event.stopPropagation()
    if(state.active&&!cancel)state.target=nearestPlantingSlot(state.origin.x+event.clientX-state.startX+viewport.current.scrollLeft-state.scroll,state.plants,state.id,state.width)
    drag.current=null;cleanup();restore(state)
    if(!state.active)return
    blocked.current=true
    if(!cancel&&state.target!==null&&state.target!==state.position){try{onMove(state.id,state.target)}catch(error){onError(error.message)}}
    else if(!cancel&&state.target===null)onError('Busca un espacio libre del terreno. Tu flor vuelve a su lugar.')
    state.element.setAttribute('data-replanted','true')
    resetTimer.current=setTimeout(()=>state.element.removeAttribute('data-replanted'),500)
  }
  const consumeClick=event=>{if(blocked.current&&event.detail>0){blocked.current=false;event.preventDefault();event.stopPropagation();return true}return false}
  return {begin,move,finish,consumeClick}
}
