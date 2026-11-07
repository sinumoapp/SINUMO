import { useEffect, useRef } from 'react'
import HomeIcon from './HomeIcon'
import { learningModules, moduleStates } from '../../data/modules'
import '../../styles/modules.css'

function ModuleNode({ module, onOpen }) {
  const face = useRef(null)
  const animation = useRef(null)
  const pending = useRef(false)
  useEffect(() => () => { pending.current = false; animation.current?.cancel() }, [])
  const activate = async () => {
    if (pending.current || module.status === 'locked') return
    pending.current = true
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && face.current?.animate) {
      // Una sola secuencia; la cara y la presión del botón usan capas separadas.
      const motion = face.current.animate([
        { transform: 'perspective(600px) rotateY(0deg) translateY(0) rotateZ(0deg)', offset: 0 },
        { transform: 'perspective(600px) rotateY(180deg) translateY(-2px) rotateZ(0deg)', offset: .13 },
        { transform: 'perspective(600px) rotateY(360deg) translateY(0) rotateZ(0deg)', offset: .27 },
        { transform: 'perspective(600px) rotateY(360deg) translateY(-4px) rotateZ(5deg)', offset: .44 },
        { transform: 'perspective(600px) rotateY(360deg) translateY(2px) rotateZ(-3deg)', offset: .65 },
        { transform: 'perspective(600px) rotateY(360deg) translateY(-1px) rotateZ(1deg)', offset: .83 },
        { transform: 'perspective(600px) rotateY(360deg) translateY(0) rotateZ(0deg)', offset: 1 },
      ], { duration: 1100, easing: 'ease-in-out' })
      animation.current = motion
      try { await motion.finished } catch { return }
    }
    if (pending.current) { pending.current = false; onOpen(module.id) }
  }
  const state = moduleStates[module.status]
  return <div className={`module-node module-node--${module.status}`}>
    <button type="button" className="module-button" disabled={module.status === 'locked'} onClick={activate} aria-label={`Módulo ${module.title}. ${state.label}`}>
      <span ref={face} className="module-coin"><HomeIcon name={module.icon} /><span className="module-coin-shine" aria-hidden="true" /></span>
    </button>
    <strong>{module.title}</strong>
    <span className="module-status"><HomeIcon name={state.icon} />{state.label}</span>
  </div>
}

export default function ModulesPage({ onBack, onOpen }) {
  return <section className="modules-page" aria-labelledby="modules-title">
    <button type="button" className="modules-back" onClick={onBack}>← Atrás</button>
    <header className="modules-header">
      <p className="modules-eyebrow">MÓDULOS · RECORRIDO PRELIMINAR</p>
      <div className="modules-stage"><span className="modules-sparkles" aria-hidden="true">✧ · ✦ · ✧</span><h1 id="modules-title" tabIndex={-1}>Precontemplación</h1></div>
      <p>Explora estos primeros módulos a tu ritmo.</p>
      <small>Vista previa educativa. No representa tu etapa ni avances registrados.</small>
    </header>
    <ol className="modules-map" aria-label="Recorrido de módulos y actividades futuras">
      <svg className="modules-path" viewBox="0 0 300 1128" preserveAspectRatio="none" aria-hidden="true"><path d="M120 66 C100 150 170 175 170 232 S190 290 190 328 S180 380 180 442 S130 550 130 608 S110 660 110 704 S120 760 120 818 S170 930 170 984 S150 1040 150 1080" /></svg>
      {learningModules.flatMap((module, index) => [
        <li key={module.id} className={`modules-map-item modules-map-item--major modules-position-${index * 3}`}><ModuleNode module={module} onOpen={onOpen} /></li>,
        ...['star', 'document'].map((icon, milestone) => <li key={`${module.id}-${milestone}`} className={`modules-map-item modules-map-item--minor modules-position-${index * 3 + milestone + 1}`}>
          <span className="module-milestone" role="img" aria-label={`Actividad ${index * 2 + milestone + 1}: bloqueada, próximamente`}><HomeIcon name={icon} /><span className="module-milestone-lock"><HomeIcon name="lock" /></span></span>
        </li>),
      ])}
    </ol>
    <p className="modules-footer">Cada recorrido comienza con curiosidad. El contenido educativo estará disponible próximamente.</p>
  </section>
}

export function ModulePreview({ moduleId, onBack }) {
  const module = learningModules.find(item => item.id === moduleId) ?? learningModules[0]
  return <section className="modules-preview">
    <button type="button" className="modules-back" onClick={onBack}>← Volver a Módulos</button>
    <div className="home-card"><span className="modules-preview-icon"><HomeIcon name={module.icon} /></span><h1 tabIndex={-1}>Módulo {module.title}</h1><span className="home-tag">PRÓXIMAMENTE</span><p>Próximamente podrás explorar este contenido.</p><p>Esta vista previa no registra actividades completadas ni progreso educativo.</p></div>
  </section>
}
