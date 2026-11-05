import Button from '../../components/Button'
import AssessmentIcon from '../../components/onboarding/AssessmentIcon'
import { assessmentIds, canContinueProcess, isAssessmentValid } from '../../state/onboarding'
import { instruments } from '../../data/instruments'

export default function ProcessPage({ state, dispatch }) {
  return <>
    <h1 tabIndex={-1}>Comencemos tu proceso</h1>
    <p className="onboarding-subtitle">Necesitamos algunas respuestas para conocer tu situación y acompañarte de manera personalizada.</p>
    <div className="assessment-cards">
      {assessmentIds.map(id => {
        const title = instruments[id]?.title ?? 'Disposición al cambio'
        const subtitle = instruments[id]?.subtitle ?? '¿En qué etapa te encuentras?'
        const complete = state.completed[id] && isAssessmentValid(id, state.answers[id])
        return <button key={id} type="button" className="assessment-card" onClick={() => dispatch({ type: 'navigate', page: id })}>
          <span className={`assessment-icon assessment-icon--${id}`}><AssessmentIcon kind={id} /></span>
          <span className="assessment-card-copy"><strong>{title}</strong><span>{subtitle}</span>
            {complete && state.results[id] && <span className="assessment-result">Puntaje: {state.results[id].score}/10{state.results[id].classification && <span>{state.results[id].classification}</span>}</span>}
          </span>
          <span className={complete ? 'assessment-status is-complete' : 'assessment-status'} aria-label={complete ? 'Completada' : 'Pendiente'}>{complete ? '✓' : '›'}</span>
        </button>
      })}
    </div>
    <p className="onboarding-note">Prototipo en revisión clínica. Usa solo datos ficticios. Los resultados no sustituyen una evaluación profesional.</p>
    <Button disabled={!canContinueProcess(state)} onClick={() => dispatch({ type: 'continueProcess' })}>Continuar</Button>
  </>
}
