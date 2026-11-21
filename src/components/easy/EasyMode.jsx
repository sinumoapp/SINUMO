import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, BookOpen, ClipboardPenLine, HeartHandshake, ChartNoAxesColumnIncreasing } from 'lucide-react'
import Numo from '../Numo'
import EasyRecord from './EasyRecord'
import EasyLearn from './EasyLearn'
import EasyProgress from './EasyProgress'
import EasyInstruction from './EasyInstruction'
import { easyInstructions } from '../../data/easyInstructions'
import '../../styles/easy.css'

const actions=[['record','Registrar mi día',ClipboardPenLine],['learn','Aprender',BookOpen],['support','Necesito ayuda',HeartHandshake],['progress','Mis avances',ChartNoAxesColumnIncreasing]]
export default function EasyMode({ data,today,onSave,onSos,onNormal,busy=false,hidden=false,error='' }) {
  const [page,setPage]=useState('home'),[saving,setSaving]=useState(false)
  const scope=useRef(null)
  const disabled=busy||saving
  const openSupport=event=>{
    scope.current?.querySelectorAll('audio').forEach(element=>element.pause())
    onSos(event)
  }
  useEffect(()=>{
    if(hidden)return
    window.scrollTo({top:0,behavior:'instant'})
    scope.current?.querySelector(page==='home'?'h1':'h2')?.focus({preventScroll:true})
  },[page,hidden])
  return <main ref={scope} className="easy-screen" data-easy-page={page} hidden={hidden} inert={hidden||busy}>
    <div className="easy-shell">
      <header className="easy-header"><h1 tabIndex={-1}>SINUMO Fácil</h1>{page!=='home'&&<button type="button" className="easy-back" disabled={disabled} onClick={()=>setPage('home')}><ArrowLeft aria-hidden="true"/>Volver al inicio Fácil</button>}</header>
      {page==='home'?<>
        <section className="easy-welcome"><Numo breathing={false}/><EasyInstruction instruction={easyInstructions.home}/><h2 tabIndex={-1}>¿Qué te gustaría hacer hoy?</h2></section>
        <nav className="easy-actions" aria-label="Acciones de SINUMO Fácil">{actions.map(([key,label,Icon])=><button type="button" key={key} data-easy-action={key} disabled={disabled} onClick={event=>key==='support'?openSupport(event):setPage(key)}><Icon aria-hidden="true"/><span>{label}</span></button>)}</nav>
      </>:page==='record'?<EasyRecord data={data} today={today} onSave={onSave} onSavingChange={setSaving}/>:page==='learn'?<EasyLearn realProgress={data.wallet?.educationProgress}/>:<EasyProgress data={data} today={today}/>}
      {error&&<p role="alert" className="easy-panel">{error}</p>}
      <footer className="easy-footer"><button type="button" className="easy-normal" disabled={disabled} onClick={onNormal}>{busy?'Guardando modo…':'Volver a SINUMO normal'}</button></footer>
    </div>
  </main>
}
