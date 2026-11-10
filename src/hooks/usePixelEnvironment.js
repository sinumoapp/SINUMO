import { useEffect } from 'react'

// Decorative animation visibility is DOM-only: scrolling never re-renders React.
export default function usePixelEnvironment(viewport) {
  useEffect(()=>{
    const element=viewport.current
    const syncVisibility=()=>{element.setAttribute('data-environment-paused',String(document.hidden))}
    syncVisibility()
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)entry.target.setAttribute('data-in-view',String(entry.isIntersecting))
    },{root:element,rootMargin:'80px',threshold:0})
    const observeSections=()=>{element.querySelectorAll('.pixel-section').forEach(section=>observer.observe(section))}
    observeSections()
    const changes=new MutationObserver(entries=>{if(entries.some(entry=>entry.addedNodes.length))observeSections()})
    changes.observe(element.firstElementChild,{childList:true})
    document.addEventListener('visibilitychange',syncVisibility)
    return()=>{observer.disconnect();changes.disconnect();document.removeEventListener('visibilitychange',syncVisibility)}
  },[viewport])
}
