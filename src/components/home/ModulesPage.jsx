import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import HomeIcon from './HomeIcon'
import { educationalStages, learningPath, moduleStates } from '../../data/modules'
import { demoRewards, simulatedStatus, updateModuleSimulation, useModuleSimulation } from '../../state/moduleSimulation'
import { officialImages } from '../../assets/officialImages'
import '../../styles/modules.css'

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
    <h3>{node.title}</h3><p>Recompensa de demostración</p>
    <strong className="reward-coins">+{demoRewards.displayed[0].amount} NUMONEDAS de prueba</strong>
    <p>No se añaden a ningún saldo real.</p>
    <div className="reward-future" aria-label="Recompensas futuras por definir">Medallas · Accesorios · Otras recompensas<br /><small>Por definir</small></div>
    <button className="module-start" type="button" autoFocus onClick={onContinue}>Continuar</button>
  </dialog>
}

export default function ModulesPage({ onBack, laboratory = false }) {
  const state = useModuleSimulation()
  const [selected, setSelected] = useState(null)
  const [opened, setOpened] = useState(import.meta.env.DEV && state.enabled ? state.pending : null)
  const [reward, setReward] = useState(import.meta.env.DEV && state.enabled ? state.pending : null)
  const [advance, setAdvance] = useState(null)
  const [unlockReady, setUnlockReady] = useState(false)
  const [motionKey, setMotionKey] = useState(0)
  const scroll = useRef(state.scroll), nodeRefs = useRef({}), completeLock = useRef(false)
  const stage = educationalStages.precontemplation
  const node = learningPath.find(item => item.id === opened)
  const pending = import.meta.env.DEV && state.enabled ? state.pending : null
  useLayoutEffect(() => {
    if (!opened) {
      window.scrollTo({ top: scroll.current, behavior: 'instant' })
      if (selected) nodeRefs.current[selected]?.focus({ preventScroll: true })
    } else { window.scrollTo({ top: 0, behavior: 'instant' }); document.querySelector('.modules-preview h1')?.focus() }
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
    if (!import.meta.env.DEV || completeLock.current) return
    completeLock.current = true
    if (updateModuleSimulation('complete', opened)) setReward(opened)
    else completeLock.current = false
  }
  const select = id => { scroll.current = window.scrollY; setSelected(id); setMotionKey(value => value + 1); updateModuleSimulation('select', id) }
  const start = () => { scroll.current = window.scrollY; updateModuleSimulation('position', scroll.current); setOpened(selected) }
  const replayId = state.completed.includes(state.selected) ? state.selected : state.completed.at(-1)
  return <>
    <section className="modules-page" hidden={!!opened} aria-labelledby="modules-title">
      <button type="button" className="modules-back" onClick={onBack}>← Atrás</button>
      <header className="modules-header"><p className="modules-eyebrow">TU EXPLORACIÓN EDUCATIVA</p><div className="modules-stage"><span className="modules-sparkles" aria-hidden="true">✧ · ✦</span><h1 id="modules-title" tabIndex={-1}>{stage.title}</h1><p>{stage.subtitle}</p></div><small>Sección educativa disponible. No cambia tu etapa de disposición al abandono.</small></header>
      {import.meta.env.DEV && state.enabled && <p className="module-demo-label">SIMULACIÓN · {state.completed.length}/9 completados · Sin progreso ni recompensas reales</p>}
      {laboratory && import.meta.env.DEV && <div className="module-lab-controls">
        <label><input type="checkbox" checked={state.enabled} onChange={event => updateModuleSimulation('enable', event.target.checked)} /> Activar vista de progreso simulado</label>
        <label>Nodo para inspeccionar<select value={state.selected} onChange={event => { updateModuleSimulation('select', event.target.value); select(event.target.value) }}>{learningPath.map(item => <option key={item.id} value={item.id}>{item.title} — {simulatedStatus(item, state)}</option>)}</select></label>
        <button type="button" onClick={() => { updateModuleSimulation('reset'); setAdvance(null); setSelected(null) }}>Reiniciar recorrido / Desbloquear primer nodo</button>
        <button type="button" disabled={!state.enabled || state.completed.length === 9} onClick={() => { const id = learningPath[state.completed.length]?.id; updateModuleSimulation('complete', id); setUnlockReady(false); setAdvance(id); setMotionKey(value => value + 1) }}>Avanzar / Desbloquear siguiente</button>
        <button type="button" disabled={simulatedStatus(learningPath.find(n => n.id === state.selected), state) !== 'available' || !state.enabled} onClick={() => { scroll.current = window.scrollY; setOpened(state.selected); if (updateModuleSimulation('complete', state.selected)) setReward(state.selected) }}>Simular completado del seleccionado</button>
        <button type="button" disabled={!replayId} onClick={() => setReward(replayId)}>Repetir celebración</button>
        <button type="button" disabled={!replayId} onClick={() => { setUnlockReady(false); setAdvance(replayId); setMotionKey(value => value + 1) }}>Repetir animación del camino</button>
        <output>Completados: {state.completed.join(', ') || 'ninguno'}. Siguiente: {learningPath[state.completed.length]?.id || 'recorrido completo'}.</output>
      </div>}
      <ol className="modules-map" aria-label="Recorrido educativo de Precontemplación">
        <svg className="modules-path" viewBox="0 0 100 1620" preserveAspectRatio="none" aria-hidden="true">
          {learningPath.slice(0, -1).map((item, index) => {
            const x = [35, 55, 68, 60, 40, 32, 40, 60, 65]
            const y = index * 180 + 60, nextY = y + 180
            const d = `M${x[index]} ${y} C${x[index]} ${y + 90} ${x[index + 1]} ${nextY - 90} ${x[index + 1]} ${nextY}`
            const done = state.enabled && state.completed.includes(item.id)
            return <g key={`${item.id}-${advance === item.id ? motionKey : 'stable'}`}><path d={d} className="path-pending" />{done && <path d={d} pathLength="1" className={`path-progress ${advance === item.id ? 'path-progress--animate' : ''}`} />}</g>
          })}
        </svg>
        {learningPath.map((item, index) => {
          let status = simulatedStatus(item, state)
          const isNext = advance && learningPath.findIndex(n => n.id === advance) + 1 === index
          const animating = advance === item.id
          if (pending && !advance && (pending === item.id || learningPath.findIndex(n => n.id === pending) + 1 === index)) status = pending === item.id ? 'available' : 'locked'
          if (isNext && !unlockReady) status = 'locked'
          const info = moduleStates[status]
          return <li key={item.id} style={{ '--node-x': `${[35, 55, 68, 60, 40, 32, 40, 60, 65][index]}%` }} className={`modules-map-item module-node--${status} ${item.kind === 'activity' ? 'module-small' : ''} ${animating ? 'module-just-completed' : ''} ${isNext ? 'module-just-unlocked' : ''}`}>
            <div className="module-node" key={`${item.id}-${animating || isNext ? motionKey : ''}`}>
              <button ref={element => { nodeRefs.current[item.id] = element }} type="button" className={`module-button ${selected === item.id ? 'module-selected' : ''}`} disabled={status === 'locked' || !!advance} onClick={() => select(item.id)} aria-pressed={selected === item.id} aria-label={`${item.title}. ${info.label}`}>
                <span key={selected === item.id ? motionKey : 'idle'} className={`module-coin ${selected === item.id ? 'module-select-motion' : ''}`}><HomeIcon name={item.icon} /><span className="module-badge"><HomeIcon name={info.icon} /></span></span>
              </button>
              <strong>{item.title}</strong><span className="module-status"><HomeIcon name={info.icon} />{info.label}</span>
              <div className="module-action-slot">{selected === item.id && status !== 'locked' && <button type="button" className="module-start" disabled={!!advance} onClick={start}>{status === 'completed' ? 'Revisar' : 'Iniciar'}</button>}</div>
            </div>
          </li>
        })}
      </ol>
      <p className="modules-footer" role="status">{state.enabled && state.completed.length === 9 ? '¡Has completado el recorrido de prueba! Tu etapa de cambio se mantiene independiente.' : 'Cada recorrido comienza con curiosidad. Contenidos en preparación.'}</p>
    </section>
    {node && <section className="modules-preview"><button type="button" className="modules-back" onClick={returnToMap}>← Volver al camino</button><div className="home-card"><span className="modules-preview-icon"><HomeIcon name={node.icon} /></span><h1 tabIndex={-1}>{node.title}</h1><span className="home-tag">CONTENIDO EN PREPARACIÓN</span><p>Este espacio recibirá el contenido del equipo profesional.</p>{import.meta.env.DEV && state.enabled && <><p>Prueba aislada. No registra formación real.</p><button className="module-start" type="button" disabled={state.completed.includes(node.id) || !!reward} onClick={complete}>{state.completed.includes(node.id) ? 'Completado en la simulación' : 'Completar'}</button></>}</div></section>}
    {import.meta.env.DEV && reward && <Reward node={learningPath.find(item => item.id === reward)} final={state.completed.length === 9} onContinue={returnToMap} />}
  </>
}
