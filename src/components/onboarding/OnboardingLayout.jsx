import { useEffect, useRef, useState } from 'react'
import SkipDialog from './SkipDialog'

export default function OnboardingLayout({ page, phase = 'idle', busy = false, duration = 225, focusKey = page, onBack, onMode, onSkip, children }) {
  const [showSkip, setShowSkip] = useState(false)
  const content = useRef(null)
  const skipOpener = useRef(null)
  const progress = page === 'trusted-contact' ? 4 : ['personalization', 'welcome'].includes(page) ? 3 : page === 'consumption' ? 2 : 1
  const canSkip = !['personalization', 'welcome', 'trusted-contact'].includes(page)
  const backToMode = onMode && page === 'process'
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [page, focusKey])
  useEffect(() => {
    if (!busy) (content.current.querySelector('[data-onboarding-focus]') ?? content.current.querySelector('h1'))?.focus()
  }, [page, busy, focusKey])
  return <main className="screen onboarding-screen">
    <div className="onboarding-shell">
      <header className="onboarding-header">
        <button type="button" className="onboarding-link" disabled={busy} onClick={onBack}><span aria-hidden="true">‹</span> {backToMode ? 'Cambiar modalidad' : 'Atrás'}</button>
        {canSkip && <button ref={skipOpener} type="button" className="onboarding-link" disabled={busy} onClick={() => setShowSkip(true)}>Saltar por ahora</button>}
      </header>
      {onMode && page !== 'process' && <button type="button" className="onboarding-link onboarding-mode-link" disabled={busy} onClick={onMode}>Cambiar modalidad</button>}
      <div className="onboarding-progress" role="progressbar" aria-label="Recorrido de registro inicial"
        aria-valuemin={0} aria-valuemax={5} aria-valuenow={progress}
        aria-valuetext={page === 'trusted-contact' ? 'Último paso opcional: contacto de confianza.' : page === 'welcome' ? 'Personalización lista. A continuación puedes agregar un contacto de confianza.' : `Etapa ${progress} de 4 disponibles. Un segmento reservado.`}>
        {[1, 2, 3, 4, 5].map(step => <span key={step} className={step <= progress ? 'is-current' : ''} />)}
      </div>
      <div ref={content} className={`onboarding-content onboarding-content--${phase}${page === 'readiness' ? ' onboarding-content--readiness' : ''}`}
        style={{ '--onboarding-transition-duration': `${duration}ms` }} inert={busy} aria-busy={busy}>{children}</div>
    </div>
    {showSkip && <SkipDialog openerRef={skipOpener} onDismiss={() => setShowSkip(false)} onConfirm={() => { setShowSkip(false); onSkip() }} />}
  </main>
}
