import { useEffect, useRef } from 'react'
export default function useGardenScroll(viewport) {
  const drag=useRef(null),moved=useRef(false),frame=useRef(null),target=useRef(0)
  useEffect(()=>{
    const element=viewport.current
    const wheel=event=>{
      if(Math.abs(event.deltaX)>=Math.abs(event.deltaY)||event.ctrlKey)return
      const delta=event.deltaY*(event.deltaMode===1?18:event.deltaMode===2?element.clientWidth:1)
      const end=element.scrollWidth-element.clientWidth
      if((delta<0&&element.scrollLeft<=0)||(delta>0&&element.scrollLeft>=end))return
      event.preventDefault();element.scrollLeft+=delta
    }
    element.addEventListener('wheel',wheel,{passive:false})
    return()=>{element.removeEventListener('wheel',wheel);if(frame.current!==null)cancelAnimationFrame(frame.current)}
  },[viewport])
  const begin=event=>{if(!event.isPrimary||event.button!==0||event.target.closest('.pixel-plant'))return;moved.current=false;drag.current={id:event.pointerId,start:event.clientX,left:viewport.current.scrollLeft,touch:event.pointerType==='touch'}}
  const move=event=>{
    const start=drag.current;if(!start||start.id!==event.pointerId)return
    const dx=event.clientX-start.start
    if(Math.abs(dx)>7){moved.current=true;if(!start.touch)event.currentTarget.setPointerCapture(event.pointerId)}
    if(!moved.current||start.touch)return
    target.current=start.left-dx
    if(frame.current===null)frame.current=requestAnimationFrame(()=>{frame.current=null;if(viewport.current)viewport.current.scrollLeft=target.current})
  }
  const end=()=>{drag.current=null}
  const suppress=event=>{if(event.target.closest('.pixel-motive'))return;if(moved.current&&event.detail>0){event.preventDefault();event.stopPropagation();moved.current=false}}
  const key=event=>{
    if(event.target!==event.currentTarget)return
    const element=viewport.current,reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const left=event.key==='Home'?0:event.key==='End'?element.scrollWidth:element.scrollLeft+(event.key==='ArrowRight'?180:-180);element.scrollTo({left,behavior:reduced?'instant':'smooth'})}
  }
  return {begin,move,end,suppress,key}
}
