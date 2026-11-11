import useGuidedTour from '../../hooks/useGuidedTour'
import SectionTour from '../tours/SectionTour'
import { gardenTour } from '../../data/guidedTours'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Pencil, Plus, X, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import AnimatedDialog from '../AnimatedDialog'
import { PixelLandscape, PixelWateringCan } from './PixelGardenArt'
import PixelMotive from './PixelMotive'
import useFlowerDrag from '../../hooks/useFlowerDrag'
import { pixelPlantPosition, pixelWorldWidth, PIXEL_TILE_WIDTH } from './pixelGardenLayout'
import useGardenScroll from '../../hooks/useGardenScroll'
import usePixelEnvironment from '../../hooks/usePixelEnvironment'
import { GARDEN_KEY, GROWTH_LABELS, needsWater } from '../../state/motivesGarden'
import { readGarden, saveGarden } from '../../services/motivesGarden'
import '../../styles/motives-garden.css'

function load() {
  try { return { garden: readGarden(), error: '' } }
  catch (error) { return { garden: null, error: error.message || 'No pudimos abrir tu jardín. Tus datos no se han cambiado.' } }
}
function MotiveEditor({ plant, openerRef, onDismiss, onCommit }) {
  const [text, setText] = useState(plant?.text ?? '')
  const [error, setError] = useState('')
  const saving = useRef(false)
  return <AnimatedDialog className="garden-dialog" labelledBy="garden-dialog-title" openerRef={openerRef} onDismiss={onDismiss} initialFocus="#garden-motive-text" dismissOutside>
    {({ close }) => <div className="garden-card-body">
      <button type="button" className="garden-close" aria-label="Cerrar editor de motivo" onClick={() => close()}><X size={20}/></button>
      <form onSubmit={event => {
        event.preventDefault()
        if (saving.current || !text.trim()) return
        saving.current = true
        try { onCommit({ type: plant ? 'edit' : 'add', id: plant?.id, text }); close() }
        catch (failure) { setError(failure.message); saving.current = false }
      }}>
        <span className="garden-card-eyebrow">UNA SEMILLA DE LO QUE IMPORTA</span>
        <h2 id="garden-dialog-title">{plant ? 'Cuida tus palabras' : '¿Qué motivo quieres agregar?'}</h2>
        <label htmlFor="garden-motive-text">Tu motivo</label>
        <textarea id="garden-motive-text" value={text} onChange={event => setText(event.target.value)} maxLength={240} rows={4} required placeholder="Algo que quieras tener presente…" aria-describedby="garden-motive-help" />
        <p id="garden-motive-help" className="garden-soft-copy">Solo para ti, guardado en este dispositivo. {text.length}/240</p>
        {error && <p role="alert" className="garden-error">{error}</p>}
        <button className="garden-primary" type="submit" disabled={!text.trim()}>{plant ? 'Guardar cambios' : 'Plantar mi motivo'}</button>
      </form>
    </div>}
  </AnimatedDialog>
}
function DeleteMotive({plant,openerRef,onDismiss,onConfirm}){
  const [error,setError]=useState('')
  const busy=useRef(false)
  return <AnimatedDialog className="garden-dialog" labelledBy="garden-delete-title" openerRef={openerRef} initialFocus=".garden-delete-cancel" onDismiss={onDismiss}>
    {({close})=><div className="garden-card-body"><h2 id="garden-delete-title">¿Eliminar este motivo?</h2><p className="garden-motive-quote">{plant.text}</p><p className="garden-soft-copy">Se eliminarán este motivo y su planta de tu jardín.</p>{error&&<p role="alert" className="garden-error">{error}</p>}<div className="garden-message-actions"><button className="garden-delete-cancel" type="button" onClick={()=>close()}>Cancelar</button><button type="button" className="garden-delete-confirm" onClick={()=>{if(busy.current)return;busy.current=true;try{onConfirm(plant);close()}catch(failure){busy.current=false;setError(failure.message)}}}>Eliminar</button></div></div>}
  </AnimatedDialog>
}
export default function MotivesGarden({onBack,navigationReady=true,onMotiveCreated,guidance}){
  const [loaded,setLoaded]=useState(load),[editor,setEditor]=useState(null),[selectedId,setSelectedId]=useState(null)
  const [now,setNow]=useState(Date.now),[createdId,setCreatedId]=useState(null),[confirmDelete,setConfirmDelete]=useState(null)
  const [watering,setWatering]=useState({}),[growing,setGrowing]=useState({}),[departures,setDepartures]=useState([])
  const [announcement,setAnnouncement]=useState(''),[actionError,setActionError]=useState('')
  const viewport=useRef(null),marker=useRef(null),back=useRef(null),opener=useRef(null),timers=useRef(new Map())
  const scroll=useGardenScroll(viewport),garden=loaded.garden
  const tourScope = useRef(null)
  const hasFlowers = Boolean(garden?.plants.length), hasWater = Boolean(garden?.plants.some(plant=>needsWater(plant,now)))
  const tourConfig = useMemo(()=>({...gardenTour, steps: gardenTour.steps.map(step=>step.id==='garden-flowers'&&!hasFlowers ? {...step, allowOverlap:true, message:'Cuando agregues un motivo, su flor aparecerá en esta zona. Podrás tocarla para recordarlo o mantenerla presionada para moverla.'} : step.id==='garden-water'&&!hasWater ? {...step, allowOverlap:true, illustration:PixelWateringCan, illustrationLabel:'Ejemplo de la regadera que aparece cuando una flor necesita agua'} : step)}),[hasFlowers,hasWater])
  const tour = useGuidedTour({...guidance, tour:tourConfig, scopeRef:tourScope, eligible:Boolean(guidance?.eligible&&navigationReady&&!editor&&!confirmDelete&&!selectedId&&!createdId&&!Object.values(watering).some(Boolean)&&!Object.values(growing).some(Boolean)), ready:Boolean(guidance?.ready&&garden)})
  usePixelEnvironment(viewport)
  useEffect(()=>{
    const previous=document.body.style.overflow,effectTimers=timers.current
    document.body.style.overflow='hidden';document.body.dataset.gardenActive='true';back.current?.focus({preventScroll:true})
    const tick=()=>{if(!document.hidden)setNow(Date.now())}
    const sync=event=>{if(event.key===GARDEN_KEY||event.key===null){setLoaded(load());setNow(Date.now())}}
    const timer=setInterval(tick,60000)
    window.addEventListener('storage',sync);document.addEventListener('visibilitychange',tick)
    return()=>{document.body.style.overflow=previous;delete document.body.dataset.gardenActive;clearInterval(timer);effectTimers.forEach(clearTimeout);window.removeEventListener('storage',sync);document.removeEventListener('visibilitychange',tick)}
  },[])
  useLayoutEffect(()=>{
    if(!createdId)return
    const plant=garden?.plants.find(item=>item.id===createdId)
    if(plant){const{x}=pixelPlantPosition(plant.position);viewport.current.scrollTo({left:x-viewport.current.clientWidth/2,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
  },[createdId,garden])
  useEffect(()=>{if(!createdId)return;const timer=setTimeout(()=>setCreatedId(null),1800);return()=>clearTimeout(timer)},[createdId])
  const select=useCallback((id,element)=>{opener.current=element;setActionError('');setSelectedId(value=>value===id?null:id);requestAnimationFrame(()=>document.getElementById('garden-motive-message')?.focus({preventScroll:true}))},[])
  const onBorn=useCallback(id=>setCreatedId(value=>value===id?null:value),[])
  const onGrowthEnd=useCallback(id=>setGrowing(value=>({...value,[id]:false})),[])
  const selected=garden?.plants.find(plant=>plant.id===selectedId)
  const width=pixelWorldWidth([...(garden?.plants??[]),...departures])
  const commit=useCallback(action=>{
    const before=readGarden(),previous=before.plants.find(plant=>plant.id===action.id)
    const next=saveGarden(action);setLoaded({garden:next,error:''});setNow(Date.now());setActionError('')
    if(action.type==='add'){onMotiveCreated?.().catch(()=>{});setSelectedId(null);setCreatedId(next.plants.at(-1).id);setAnnouncement('Una nueva semilla. Puedes darle su primer riego ahora.')}
    else if(action.type==='water'&&previous&&needsWater(previous)){
      const grown=next.plants.find(plant=>plant.id===action.id)
      setWatering(value=>({...value,[action.id]:true}));if(grown.stage>previous.stage)setGrowing(value=>({...value,[action.id]:true}))
      clearTimeout(timers.current.get(action.id))
      timers.current.set(action.id,setTimeout(()=>{setWatering(value=>({...value,[action.id]:false}));setGrowing(value=>({...value,[action.id]:false}));timers.current.delete(action.id)},1450))
      setAnnouncement(grown.stage>previous.stage?`Tu planta creció: ${GROWTH_LABELS[grown.stage]}.`:'Tu flor plena está regada.')
    }else if(action.type==='move')setAnnouncement('Tu flor tiene un nuevo lugar en el jardín.')
    else if(action.type==='edit')setAnnouncement('Tu motivo se ha actualizado.')
    return next
  },[onMotiveCreated])
  const move=useCallback((id,position)=>commit({type:'move',id,position}),[commit])
  const failMove=useCallback(message=>{setActionError(message);setAnnouncement(message)},[])
  const drag=useFlowerDrag(viewport,marker,garden?.plants??[],width,move,failMove)
  const water=useCallback(id=>{try{commit({type:'water',id})}catch(error){setActionError(error.message);setAnnouncement(error.message)}},[commit])
  const closeSelection=()=>{setSelectedId(null);if(opener.current?.isConnected)opener.current.focus({preventScroll:true});else back.current?.focus({preventScroll:true})}
  const accessibleMove=direction=>{
    const occupied=new Set(garden.plants.filter(p=>p.id!==selected.id).map(p=>p.position)),limit=width/PIXEL_TILE_WIDTH*3
    let position=selected.position+direction
    while(position>=0&&position<limit&&occupied.has(position))position+=direction
    if(position<0||position>=limit){setAnnouncement('No hay un espacio libre en esa dirección.');return}
    try{move(selected.id,position);const{x}=pixelPlantPosition(position);viewport.current.scrollTo({left:x-viewport.current.clientWidth/2,behavior:'instant'});requestAnimationFrame(()=>{const element=viewport.current.querySelector(`[data-motive-id="${CSS.escape(selected.id)}"]`);element?.setAttribute('data-replanted','true');setTimeout(()=>element?.removeAttribute('data-replanted'),500)})}catch(error){failMove(error.message)}
  }
  const remove=plant=>{
    commit({type:'delete',id:plant.id});setSelectedId(null);setDepartures(value=>[...value,plant]);setAnnouncement('El motivo se ha retirado de tu jardín.')
    timers.current.set(`delete-${plant.id}`,setTimeout(()=>{setDepartures(value=>value.filter(item=>item.id!==plant.id));timers.current.delete(`delete-${plant.id}`)},650))
  }
  return <main ref={tourScope} data-tour-section="garden" className={`motives-garden ${selected?'garden-has-selection':''}`} aria-labelledby="garden-title" data-editor-open={!!editor||!!confirmDelete} onPointerDownCapture={event=>{if(!event.target.closest('.pixel-motive, .garden-motive-message, .garden-dialog, .numo-tour'))setSelectedId(null)}} onKeyDown={event=>{if(event.key==='Escape'&&!tour.active&&!editor&&!confirmDelete){event.stopPropagation();closeSelection()}}}>
    <button ref={back} type="button" className="garden-back" disabled={!navigationReady} aria-label="Volver al inicio de SINUMO" onClick={onBack}><ArrowLeft size={23}/></button>
    <SectionTour controller={tour} tour={tourConfig} scopeRef={tourScope} disabled={!navigationReady||!!editor||!!confirmDelete||!!selectedId}/>
    <header className="garden-heading"><h1 id="garden-title">Tu jardín de motivos</h1></header>
    {selected&&!editor&&!confirmDelete&&<aside id="garden-motive-message" className="garden-motive-message" tabIndex={-1} aria-label="Motivo seleccionado">
      <button type="button" className="garden-message-close" aria-label="Cerrar motivo" onClick={closeSelection}><X size={18}/></button>
      <span className="garden-message-stage">{GROWTH_LABELS[selected.stage]}</span><p className="garden-motive-quote" role="status">{selected.text}</p>
      <div className="garden-message-actions">{needsWater(selected,now)&&<button type="button" className="garden-panel-water" onClick={()=>water(selected.id)}><PixelWateringCan/>Regar</button>}<button type="button" onClick={event=>{opener.current=event.currentTarget;setEditor({id:selected.id})}}><Pencil size={15}/>Editar</button><button type="button" onClick={event=>{opener.current=event.currentTarget;setConfirmDelete(selected)}}><Trash2 size={15}/>Eliminar</button></div>
      <div className="garden-move-actions" role="group" aria-label="Reubicar la flor sin arrastrar"><button type="button" aria-label="Mover al siguiente espacio libre a la izquierda" onClick={()=>accessibleMove(-1)}><ChevronLeft size={16}/></button><span>Reubicar</span><button type="button" aria-label="Mover al siguiente espacio libre a la derecha" onClick={()=>accessibleMove(1)}><ChevronRight size={16}/></button></div>
      {actionError&&<p role="alert" className="garden-error">{actionError}</p>}
    </aside>}
    {loaded.error&&<div className="garden-storage-error garden-error" role="alert"><p>{loaded.error}</p><button type="button" onClick={()=>setLoaded(load())}>Reintentar</button></div>}
    <div ref={viewport} data-tour-id="garden-scene" data-tour-scroll className="pixel-viewport" role="region" aria-label="Tu mundo de motivos. Desliza el fondo para explorar. Arrastra las flores para reubicarlas o usa su panel. Las flechas izquierda y derecha, Inicio y Fin recorren el jardín." tabIndex={0} onKeyDown={scroll.key} onPointerDown={scroll.begin} onPointerMove={scroll.move} onPointerUp={scroll.end} onPointerCancel={scroll.end} onLostPointerCapture={event=>{if(event.target===event.currentTarget)scroll.end()}} onClickCapture={scroll.suppress} onClick={event=>{if(!event.target.closest('.pixel-motive'))setSelectedId(null)}}>
      <div className="pixel-world" style={{width,'--pixel-far-drift':`${Math.round(width/3*.035)}px`}}>
        {Array.from({length:width/PIXEL_TILE_WIDTH},(_,section)=><div className="pixel-section" key={section} style={{left:section*PIXEL_TILE_WIDTH,'--ambient-phase':`${-section*3}s`}}><PixelLandscape section={section}/></div>)}
        <div ref={marker} className="pixel-landing-marker" aria-hidden="true"/>
        {garden?.plants.map(plant=><PixelMotive key={plant.id} plant={plant} selected={plant.id===selectedId} created={plant.id===createdId} thirsty={needsWater(plant,now)} watering={!!watering[plant.id]} growing={!!growing[plant.id]} onSelect={select} onWater={water} onBorn={onBorn} onGrowthEnd={onGrowthEnd} drag={drag}/>)}
        {departures.map(plant=><PixelMotive key={`departing-${plant.id}`} plant={plant} departing drag={drag} onSelect={select}/>)}
      </div>
    </div>
    <footer className="garden-footer"><button type="button" data-tour-id="garden-add" className="garden-primary garden-add" disabled={!garden} onClick={event=>{opener.current=event.currentTarget;setSelectedId(null);setEditor({add:true})}}><Plus size={21}/>Agregar un motivo</button></footer>
    <span className="home-sr-only" role="status" aria-live="polite">{announcement}</span>
    {editor&&garden&&<MotiveEditor key={editor.id??'add'} plant={garden.plants.find(plant=>plant.id===editor.id)} openerRef={opener} onDismiss={()=>setEditor(null)} onCommit={commit}/>}
    {confirmDelete&&<DeleteMotive plant={confirmDelete} openerRef={opener} onDismiss={()=>{setConfirmDelete(null);back.current?.focus({preventScroll:true})}} onConfirm={remove}/>}
  </main>
}
