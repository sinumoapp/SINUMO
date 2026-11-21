import { useEffect, useRef, useState } from 'react'
import { learningPath, moduleStates } from '../../data/modules'
import useEducationalProgress from '../../hooks/useEducationalProgress'
import HomeIcon from '../home/HomeIcon'
import EducationalVideoPlayer from '../education/EducationalVideoPlayer'
import EasyInstruction from './EasyInstruction'
import { easyInstructions } from '../../data/easyInstructions'

export default function EasyLearn({ realProgress }) {
  const [opened,setOpened]=useState(null)
  const scope=useRef(null),previous=useRef(null)
  const {statusFor,simulated}=useEducationalProgress(realProgress)
  const content=learningPath.find(node=>node.id===opened&&node.kind==='module')
  useEffect(()=>{
    if(opened){window.scrollTo({top:0,behavior:'instant'});scope.current?.querySelector('h1')?.focus({preventScroll:true})}
    else if(previous.current)scope.current?.querySelector(`[data-module-id="${previous.current}"] button`)?.focus()
  },[opened])
  if(content)return <div ref={scope}><EducationalVideoPlayer key={content.id} {...content} variant="easy" onBack={()=>setOpened(null)}/></div>
  return <section ref={scope} className="easy-learn">
    <h2 tabIndex={-1}>Aprender</h2><EasyInstruction instruction={easyInstructions.learn}/>
    {simulated&&<p role="status">Simulación del laboratorio. No cambia tu progreso real.</p>}
    {learningPath.filter(node=>node.kind==='module').map(node=>{
      const status=statusFor(node),info=moduleStates[status]
      return <article key={node.id} className="easy-panel easy-module" data-module-id={node.id} data-module-status={status}>
        <h3><HomeIcon name={node.icon}/>{node.title}</h3><p className="easy-module-status">{info.label}</p>
        {(node.availability!=='available'||!node.videoUrl)&&<p>Este contenido estará disponible próximamente.</p>}
        {status==='locked'?<p>Primero debes completar los contenidos anteriores del recorrido.</p>:<button type="button" className="easy-primary" onClick={()=>{previous.current=node.id;setOpened(node.id)}}>{status==='completed'?'Revisar contenido':'Ver contenido'}</button>}
      </article>
    })}
    <p>El recorrido y sus requisitos son los mismos que en SINUMO normal.</p>
  </section>
}
