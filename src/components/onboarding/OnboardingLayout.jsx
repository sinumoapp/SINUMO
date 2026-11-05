import { useEffect, useRef, useState } from 'react'
import SkipDialog from './SkipDialog'

export default function OnboardingLayout({ page, phase = 'idle', busy = false, duration = 225, focusKey = page, onBack, onSkip, children }) {
  const [showSkip, setShowSkip] = useState(false)
  const content = useRef(null)
  const progress = page === 'consumption' || page === 'welcome' ? 2 : 1
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [page, focusKey])
  useEffect(() => {
    if (!busy) (content.current.querySelector('[data-onboarding-focus]') ?? content.current.querySelector('h1'))?.focus()
  }, [page, busy, focusKey])
  return <main className="screen onboarding-screen">
    <div className="onboarding-shell">
      <header className="onboarding-header">
        <button type="button" className="onboarding-link" disabled={busy} onClick={onBack}><span aria-hidden="true">‹</span> Atrás</button>
        <button type="button" className="onboarding-link" disabled={busy || page === 'welcome'} onClick={() => setShowSkip(true)}
          title={page === 'welcome' ? 'No hay más etapas disponibles para saltar' : undefined}>Saltar por ahora</button>
      </header>
      <div className="onboarding-progress" role="progressbar" aria-label="Recorrido de registro inicial"
        aria-valuemin={0} aria-valuemax={5} aria-valuenow={progress}
        aria-valuetext={page === 'welcome' ? 'Fin de las dos etapas disponibles. Tres segmentos reservados para futuras etapas.' : `Etapa ${progress} de 2 disponibles. Tres segmentos reservados.`}>
        {[1, 2, 3, 4, 5].map(step => <span key={step} className={step <= progress ? 'is-current' : ''} />)}
      </div>
      <div ref={content} className={`onboarding-content onboarding-content--${phase}${page === 'readiness' ? ' onboarding-content--readiness' : ''}`}
        style={{ '--onboarding-transition-duration': `${duration}ms` }} inert={busy} aria-busy={busy}>{children}</div>
    </div>
    {showSkip && <SkipDialog onDismiss={() => setShowSkip(false)} onConfirm={() => { setShowSkip(false); onSkip() }} />}
  </main>
}
