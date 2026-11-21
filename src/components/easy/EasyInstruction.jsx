import { useEffect, useRef, useState } from 'react'
import { educationalMediaUrl } from '../../utils/educationalMedia'

export default function EasyInstruction({ instruction }) {
  const audio=useRef(null),[playing,setPlaying]=useState(false),[error,setError]=useState('')
  const source=instruction.audioAvailable ? educationalMediaUrl(instruction.audioUrl) : null
  useEffect(()=>{
    const element=audio.current
    if(!element)return
    const pauseHidden=()=>{if(document.hidden)element.pause()}
    document.addEventListener('visibilitychange',pauseHidden)
    return()=>{document.removeEventListener('visibilitychange',pauseHidden);element.pause();element.removeAttribute('src');element.load()}
  },[source])
  const play=async(repeat=false)=>{
    if(!audio.current)return
    setError('')
    if(!repeat&&!audio.current.paused){audio.current.pause();return}
    if(repeat)audio.current.currentTime=0
    try{await audio.current.play()}catch{setError('No se pudo reproducir la grabación. Puedes seguir leyendo la instrucción.')}
  }
  return <div className="easy-instruction" data-instruction-id={instruction.id}>
    <p>{instruction.text}</p>
    {source&&<div className="easy-audio"><audio ref={audio} src={source} preload="none" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onError={()=>setError('La grabación no está disponible. Puedes seguir leyendo la instrucción.')}/><button type="button" onClick={()=>play()}>{playing?'Pausar':'Escuchar instrucción'}</button><button type="button" onClick={()=>play(true)}>Repetir</button>{error&&<p role="status">{error}</p>}</div>}
  </div>
}
