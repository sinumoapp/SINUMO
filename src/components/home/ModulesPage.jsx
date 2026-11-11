import useGuidedTour from '../../hooks/useGuidedTour'
import SectionTour from '../tours/SectionTour'
import { modulesTour } from '../../data/guidedTours'
import EducationalVideoPlayer from '../education/EducationalVideoPlayer'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import HomeIcon from './HomeIcon'
import { educationalProgress } from '../../state/educationalProgress'
import { educationalStages, learningPath, moduleStates, moduleMapLayout } from '../../data/modules'
import { demoRewardsFor, simulatedStatus, updateModuleSimulation, useModuleSimulation } from '../../state/moduleSimulation'
import { officialImages } from '../../assets/officialImages'
import '../../styles/modules.css'

const moduleTourVariants = [false,true].map(completed => [false,true].map(review => ({...modulesTour,steps:modulesTour.steps.map(step=>completed&&step.id==='modules-select' ? {...step,message:'Ya completaste este recorrido. Puedes seleccionar un círculo completado para revisarlo.'} : step.id==='modules-start'&&review ? {...step,message:'Puedes pulsar Revisar para volver a un contenido completado y regresar después al camino.'} : step)})))

function Reward({ node, final, onContinue }) {
  const dialog = useRef(null)
  useEffect(() => {
    const opener = document.activeElement
    dialog.current.showModal()
    return () => { if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [])
  return <dialog ref={dialog} className="module-reward" aria-labelledby="module-reward-title" onCancel={event => { event.preventDefault(); onContinue() }}>
    <span className="reward-sparkles" aria-hidden="true">✧ · ✦ · ✧</span>
    <h2 id="module-reward-title">{final ? '¡Recorrido completado!' : '¡Contenido completado!'}</h2>
    <img className="reward-numo" src={officialImages.numo} alt="NUMO celebra contigo" />
    <h3>{node.title}</h3><p>Simulación: recompensa de demostración</p>
    <strong className="reward-coins">+{demoRewardsFor(node).amount} NUMONEDAS de prueba</strong>
    <p>No se añaden a ningún saldo real.</p>
    <div className="reward-future" aria-label="Recompensas futuras por definir">Medallas · Accesorios · Otras recompensas<br /><small>Por definir</small></div>
    <button className="module-start" type="button" autoFocus onClick={onContinue}>Continuar</button>
  </dialog>
}

export default function ModulesPage({ onBack, laboratory = false, realProgress = [], initialTarget = null, navigationReady = true, mapOnly = false, guidance }) {
  const state = useModuleSimulation()
  const [selected, setSelected] = useState(() => learningPath.some(node => node.id === initialTarget) ? initialTarget : null)
  const [opened, setOpened] = useState(import.meta.env.DEV && state.enabled && !mapOnly ? state.pending : null)
  const [reward, setReward] = useState(import.meta.env.DEV && state.enabled && !mapOnly ? state.pending : null)
  const [advance, setAdvance] = useState(null)
  const [unlockReady, setUnlockReady] = useState(false)
  const [motionKey, setMotionKey] = useState(0)
  const scroll = useRef(state.scroll), nodeRefs = useRef({}), completeLock = useRef(false), returnNode = useRef(null)
  const stage = educationalStages.precontemplation
  useEffect(() => {
    // A Home shortcut always opens the map, even if a previous DEV animation
    // was interrupted. Only acknowledge that presentation, never completion.
    if (import.meta.env.DEV && mapOnly) updateModuleSimulation('ack')
  }, [mapOnly])
  const { statusFor } = educationalProgress(realProgress, import.meta.env.DEV && state.enabled ? state : null)
  const tourScope = useRef(null)
  const availableNode = learningPath.find(item=>statusFor(item)==='available')
  const previousSelection = learningPath.find(item=>item.id===selected&&statusFor(item)!=='locked')
  const tutorialNode = previousSelection ?? availableNode ?? learningPath[0]
  const availableId = availableNode?.id, tutorialId = tutorialNode.id
  const tourConfig = moduleTourVariants[availableId ? 0 : 1][tutorialId!==availableId ? 1 : 0]
  const tour = useGuidedTour({...guidance,tour:tourConfig,scopeRef:tourScope,eligible:Boolean(guidance?.eligible&&navigationReady&&!laboratory&&!opened&&!reward&&!advance&&!(state.enabled&&state.pending)),ready:Boolean(guidance?.ready)})
  const visualSelection = tour.active ? tutorialNode.id : selected
  const targetHandled = useRef(null)
  useEffect(() => {
    if (!navigationReady || !initialTarget || targetHandled.current === initialTarget) return
    const target = nodeRefs.current[initialTarget]
    if (!target) return
    const frame = requestAnimationFrame(() => {
      targetHandled.current = initialTarget
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      target.closest('[data-node-id]').scrollIntoView({ block: 'center', behavior: reduced ? 'instant' : 'smooth' })
      if (target.disabled) target.closest('[data-node-id]').focus({ preventScroll: true })
      else target.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [initialTarget, navigationReady])
  const node = learningPath.find(item => item.id === opened)
  const pending = import.meta.env.DEV && state.enabled ? state.pending : null
  useLayoutEffect(() => {
    if (!opened) {
      window.scrollTo({ top: scroll.current, behavior: 'instant' })
      const focusId = selected ?? returnNode.current
      if (focusId) nodeRefs.current[focusId]?.focus({ preventScroll: true })
    } else { window.scrollTo({ top: 0, behavior: 'instant' }); document.querySelector('.modules-preview h1, .educational-player h1')?.focus() }
  }, [opened, selected])
  useEffect(() => {
    if (!advance) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const unlockTimer = setTimeout(() => setUnlockReady(true), reduced ? 0 : 1250)
    const timer = setTimeout(() => { setAdvance(null); updateModuleSimulation('ack') }, reduced ? 0 : 2100)
    return () => { clearTimeout(timer); clearTimeout(unlockTimer) }
  }, [advance, motionKey])
  const returnToMap = () => {
    setReward(null); setOpened(null); completeLock.current = false
    if (pending) { setUnlockReady(false); setAdvance(pending); setMotionKey(value => value + 1) }
  }
  const complete = () => {
    if (!import.meta.env.DEV || !state.enabled || completeLock.current) return
    completeLock.current = true
    if (updateModuleSimulation('complete', opened)) setReward(opened)
    else completeLock.current = false
  }
  const select = id => { scroll.current = window.scrollY; setSelected(id); setMotionKey(value => value + 1); updateModuleSimulation('select', id) }
  const start = id => {
    const target = learningPath.find(item => item.id === id)
    if (!target || statusFor(target) === 'locked' || advance) return
    scroll.current = window.scrollY; returnNode.current = id
    updateModuleSimulation('position', scroll.current)
    setSelected(null); setOpened(id)
  }
  const replayId = state.completed.includes(state.selected) ? state.selected : state.completed.at(-1)
  return <>
    <section ref={tourScope} data-tour-section="modules" className="modules-page" hidden={!!opened} aria-labelledby="modules-title">
      <button type="button" className="modules-back" onClick={onBack}>← Atrás</button>
      <SectionTour controller={tour} tour={tourConfig} scopeRef={tourScope} disabled={!navigationReady||!!advance}/>
      <header className="modules-header"><p className="modules-eyebrow">TU EXPLORACIÓN EDUCATIVA</p><div className="modules-stage"><span className="modules-sparkles" aria-hidden="true">✧ · ✦</span><h1 id="modules-title" tabIndex={-1}>{stage.title}</h1><p>{stage.subtitle}</p></div><small>Sección educativa disponible. No cambia tu etapa de disposición al abandono.</small></header>
      {import.meta.env.DEV && state.enabled && <p className="module-demo-label">SIMULACIÓN · {state.completed.length}/9 completados · Sin progreso ni recompensas reales</p>}
      {laboratory && import.meta.env.DEV && <div className="module-lab-controls">
        <label><input type="checkbox" checked={state.enabled} onChange={event => updateModuleSimulation('enable', event.target.checked)} /> Activar vista de progreso simulado</label>
        <label>Nodo para inspeccionar<select value={state.selected} onChange={event => { updateModuleSimulation('select', event.target.value); select(event.target.value) }}>{learningPath.map(item => <option key={item.id} value={item.id}>{item.title} — {statusFor(item)}</option>)}</select></label>
        <button type="button" onClick={() => { updateModuleSimulation('reset'); scroll.current = 0; returnNode.current = null; setAdvance(null); setSelected(null); setOpened(null); setReward(null); completeLock.current = false; window.scrollTo({top:0,behavior:'instant'}) }}>Reiniciar recorrido / Desbloquear primer nodo</button>
        <button type="button" disabled={!state.enabled || state.completed.length === 9 || !!pending || !!advance} onClick={() => { const id = learningPath[state.completed.length]?.id; if (updateModuleSimulation('complete', id)) { setUnlockReady(false); setAdvance(id); setMotionKey(value => value + 1) } }}>Avanzar / Desbloquear siguiente</button>
        <button type="button" disabled={simulatedStatus(learningPath.find(n => n.id === state.selected), state) !== 'available' || !state.enabled} onClick={() => { scroll.current = window.scrollY; setOpened(state.selected); if (updateModuleSimulation('complete', state.selected)) setReward(state.selected) }}>Simular completado del seleccionado</button>
        <button type="button" disabled={!replayId} onClick={() => setReward(replayId)}>Repetir celebración</button>
        <button type="button" disabled={!replayId} onClick={() => { setUnlockReady(false); setAdvance(replayId); setMotionKey(value => value + 1) }}>Repetir animación del camino</button>
        <output>Completados: {state.completed.join(', ') || 'ninguno'}. Siguiente: {learningPath[state.completed.length]?.id || 'recorrido completo'}.</output>
      </div>}
      <ol className="modules-map" style={{ '--module-row-height': `${moduleMapLayout.rowHeight}px`, '--module-map-height': `${moduleMapLayout.rowHeight * learningPath.length}px` }} aria-label="Recorrido educativo de Precontemplación">
        <svg className="modules-path" viewBox={`0 0 100 ${moduleMapLayout.rowHeight * learningPath.length}`} preserveAspectRatio="none" aria-hidden="true">
          {learningPath.slice(0, -1).map((item, index) => {
            const x = moduleMapLayout.x, half = moduleMapLayout.rowHeight / 2
            const y = index * moduleMapLayout.rowHeight + moduleMapLayout.centerY, nextY = y + moduleMapLayout.rowHeight
            const d = `M${x[index]} ${y} C${x[index]} ${y + half} ${x[index + 1]} ${nextY - half} ${x[index + 1]} ${nextY}`
            const done = statusFor(item) === 'completed'
            return <g key={`${item.id}-${advance === item.id ? motionKey : 'stable'}`}><path d={d} className="path-pending" />{done && <path d={d} pathLength="1" className={`path-progress ${advance === item.id ? 'path-progress--animate' : ''}`} />}</g>
          })}
        </svg>
        {learningPath.map((item, index) => {
          let status = statusFor(item)
          const isNext = advance && learningPath.findIndex(n => n.id === advance) + 1 === index
          const animating = advance === item.id
          if (pending && !advance && (pending === item.id || learningPath.findIndex(n => n.id === pending) + 1 === index)) status = pending === item.id ? 'available' : 'locked'
          if (isNext && !unlockReady) status = 'locked'
          const info = moduleStates[status]
          return <li key={item.id} tabIndex={-1} data-node-id={item.id} style={{ '--node-x': `${moduleMapLayout.x[index]}%` }} className={`modules-map-item module-node--${status} ${visualSelection === item.id ? 'module-targeted' : ''} ${item.kind === 'activity' ? 'module-small' : ''} ${animating ? 'module-just-completed' : ''} ${isNext ? 'module-just-unlocked' : ''}`}>
            <div data-tour-id={index===0 ? "modules-path-start" : undefined} className="module-node" key={`${item.id}-${animating || isNext ? motionKey : ''}`}>
              <button data-tour-id={item.id===(availableNode?.id ?? learningPath[0].id) ? "modules-available" : undefined} ref={element => { nodeRefs.current[item.id] = element }} type="button" className={`module-button ${visualSelection === item.id ? 'module-selected' : ''}`} disabled={status === 'locked' || !!advance} onClick={() => select(item.id)} aria-pressed={visualSelection === item.id} aria-label={`${item.title}. ${info.label}`}>
                <span key={visualSelection === item.id ? motionKey : 'idle'} className={`module-coin ${visualSelection === item.id ? 'module-select-motion' : ''}`}><HomeIcon name={item.icon} /><span className="module-badge"><HomeIcon name={info.icon} /></span></span>
              </button>
              <strong>{item.title}</strong><span className="module-status"><HomeIcon name={info.icon} />{info.label}</span>
              <div className="module-action-slot">{visualSelection === item.id && status !== 'locked' && <button type="button" data-tour-id={item.id===tutorialNode.id ? "modules-start" : undefined} className="module-start" disabled={!!advance} onClick={() => start(item.id)}>{status === 'completed' ? 'Revisar' : 'Iniciar'}</button>}</div>
            </div>
          </li>
        })}
      </ol>
      <p className="modules-footer" role="status">{state.enabled && state.completed.length === 9 ? '¡Has completado el recorrido de prueba! Tu etapa de cambio se mantiene independiente.' : 'Cada recorrido comienza con curiosidad. Contenidos en preparación.'}</p>
    </section>
    {node && (node.type === 'video'
      ? <EducationalVideoPlayer key={node.id} {...node} title={node.title} onBack={returnToMap} onSimulate={import.meta.env.DEV ? complete : undefined} simulationEnabled={state.enabled} simulationCompleted={state.completed.includes(node.id) || !!reward}/>
      : <section className="modules-preview" data-activity-id={node.id}><div className="module-content-toolbar"><button type="button" className="modules-back" aria-label="Volver al camino de Precontemplación" onClick={returnToMap}>← Volver</button>{import.meta.env.DEV && <button type="button" data-dev-complete className="module-complete-dev" disabled={!state.enabled || state.completed.includes(node.id) || !!reward} onClick={complete}>✓ Completar</button>}</div><div className="home-card"><span className="modules-preview-icon"><HomeIcon name={node.icon}/></span><h1 tabIndex={-1}>{node.title}</h1><span className="home-tag">Contenido en preparación</span><p>Actividad complementaria pendiente de definir. No utiliza video ni acredita progreso real.</p>{import.meta.env.DEV && state.enabled && <><p>Simulación aislada. No registra formación ni monedas reales.</p></>}</div></section>)}
    {import.meta.env.DEV && state.enabled && reward && <Reward node={learningPath.find(item => item.id === reward)} final={state.completed.length === 9} onContinue={returnToMap} />}
  </>
}
