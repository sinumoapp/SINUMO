import TrustedContact, { ContactCall } from '../TrustedContact'
import { useEffect, useRef, useState } from 'react'
import { SOS_PHRASES } from '../../state/sosProcess'
import '../../styles/sos.css'

const instructions = { inhale: 'Toma aire', pause: 'Pausa suave', exhale: 'Exhala suavemente' }

export default function SosExperience({ process, contact, onSaveContact }) {
  const close = useRef(null), supportButton = useRef(null), supportHeading = useRef(null), completedHeading = useRef(null), pointer = useRef(null)
  const [supportOpen, setSupportOpen] = useState(false)
  const toggleSupport = value => { process.setSupportOpen(value); setSupportOpen(value) }
  useEffect(() => {
    if (supportOpen) supportHeading.current?.focus()
    else if (process.phase === 'completed') completedHeading.current?.focus()
  }, [supportOpen, process.phase])
  const advance = event => {
    if (supportOpen || process.phase !== 'phrases' || event.target.closest('button,a,input,label,form')) return
    const phrase = event.currentTarget.querySelector('.sos-phrase')
    const opacity = phrase ? getComputedStyle(phrase).opacity : '1'
    if (process.advancePhrase() && phrase) phrase.style.setProperty('--phrase-exit-opacity', opacity)
  }
  useEffect(() => {
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.body.dataset.sosActive = 'true'
    close.current?.focus({ preventScroll: true })
    return () => { document.body.style.overflow = overflow; delete document.body.dataset.sosActive }
  }, [])
  return <main className="sos-experience" data-phase={process.phase} data-paused={process.paused} aria-label="SOS: un momento de calma" tabIndex={0} aria-describedby={process.phase === 'phrases' && !supportOpen ? 'sos-advance-help' : undefined}
    onPointerDown={event => { pointer.current = event.isPrimary && event.button === 0 ? { time: performance.now(), x: event.clientX, y: event.clientY } : null }}
    onPointerCancel={() => { pointer.current = null }}
    onClick={event => { const start = pointer.current; pointer.current = null; if (event.detail > 1 || (event.detail > 0 && (!start || performance.now() - start.time > 700 || Math.hypot(event.clientX-start.x,event.clientY-start.y)>12))) return; advance(event) }}
    onKeyDown={event => { if (event.key === 'Escape') { if (supportOpen) { toggleSupport(false); supportButton.current?.focus() } else process.exit() } else if (!event.repeat && ['Enter',' '].includes(event.key) && !event.target.closest('button,a,input,label,form')) { event.preventDefault(); advance(event) } }}>

    <button ref={close} type="button" className="sos-close" aria-label="Salir de SOS" onClick={process.exit}>×</button>
    <button ref={supportButton} type="button" className="sos-support-toggle" aria-expanded={supportOpen} aria-controls="sos-support" onClick={() => { toggleSupport(!supportOpen); if (supportOpen) supportButton.current?.focus() }}>Contacto de confianza</button>
    {supportOpen && <section id="sos-support" className="sos-support"><h1 ref={supportHeading} tabIndex={-1}>Alguien con quien contar</h1><TrustedContact contact={contact} onSave={onSaveContact}/><button type="button" onClick={() => { toggleSupport(false); supportButton.current?.focus() }}>Volver al momento de calma</button></section>}
    <div className="sos-phase-content" hidden={supportOpen}>
    {process.phase === 'phrases' && <p id="sos-advance-help" className="home-sr-only">Toca el fondo para avanzar una frase. Con el teclado, enfoca esta pantalla y pulsa Enter o espacio.</p>}
    {process.phase === 'phrases' && <h1 key={process.phraseIndex} className={`sos-phrase sos-phrase--${process.phraseStep}`} style={{ '--phase-duration': `${process.duration}ms` }} aria-live="polite">{SOS_PHRASES[process.phraseIndex]}</h1>}
    {process.phase === 'breathing' && <div className="sos-breathing">
      <p className="sos-cycle">Ciclo {process.cycle} de 3</p>
      <h1 aria-live="polite">{instructions[process.breath]}</h1>
      <div className="sos-lung-space"><svg key={`${process.cycle}:${process.breath}`} className={`sos-lungs sos-lungs--${process.breath}`} style={{ '--breath-duration': `${process.duration}ms` }} viewBox="0 0 240 220" aria-hidden="true">
        <path d="M120 18v70m0-20-25 26m25-26 25 26" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round"/>
        <path d="M95 62C71 42 29 94 25 145c-4 44 37 54 68 29 12-10 10-33 10-57V77c0-8-2-13-8-15ZM145 62c24-20 66 32 70 83 4 44-37 54-68 29-12-10-10-33-10-57V77c0-8 2-13 8-15Z" fill="var(--sos-accent)" stroke="currentColor" strokeWidth="3"/>
        <path d="m90 96-20 26m79-26 20 26M73 119l-20 13m113-13 20 13" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
      </svg></div>
      <label className="sos-pause-control"><input type="checkbox" checked={process.skipPause} onChange={event => process.setSkipPause(event.target.checked)}/>Omitir la pausa</label>
      <p className="sos-comfort">Respira a tu propio ritmo. Puedes omitir la pausa o salir en cualquier momento.</p>
      <p className="sos-demo">Demostración visual provisional. No es una pauta clínica validada ni sustituye atención médica o de urgencia.</p>
    </div>}
    {process.phase === 'completed' && <div className="sos-completed"><h1 ref={completedHeading} tabIndex={-1}>Has terminado este momento de calma</h1><p>¿Quieres llamar a tu contacto de confianza?</p>{contact ? <ContactCall contact={contact}/> : <><p>Si quieres, puedes agregar una persona de confianza para otra ocasión.</p><button type="button" onClick={() => toggleSupport(true)}>Agregar contacto</button></>}<button type="button" onClick={process.exit}>Volver a SINUMO</button></div>}
    </div>
  </main>
}
