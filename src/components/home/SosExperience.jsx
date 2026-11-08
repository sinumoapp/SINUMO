import { useEffect, useRef } from 'react'
import { SOS_PHRASES } from '../../state/sosProcess'
import '../../styles/sos.css'

const instructions = { inhale: 'Toma aire', pause: 'Pausa suave', exhale: 'Exhala suavemente' }

export default function SosExperience({ process }) {
  const close = useRef(null)
  useEffect(() => {
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.body.dataset.sosActive = 'true'
    close.current?.focus({ preventScroll: true })
    return () => { document.body.style.overflow = overflow; delete document.body.dataset.sosActive }
  }, [])
  return <main className="sos-experience" data-phase={process.phase} data-paused={process.paused} aria-label="SOS: demostración visual de un momento de calma" onKeyDown={event => { if (event.key === 'Escape') process.exit() }}>
    <button ref={close} type="button" className="sos-close" aria-label="Salir de SOS" onClick={process.exit}>×</button>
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
    {process.phase === 'completed' && <div className="sos-completed"><h1>Has terminado este momento de calma.</h1><button type="button" onClick={process.exit}>Volver a SINUMO</button><p className="sos-demo">Demostración visual provisional.</p></div>}
  </main>
}
