import Button from '../../components/Button'
import { classifyReadiness, readinessStages, readinessQuestions, nextReadinessView, readinessConflicts } from '../../state/readiness'

export default function ReadinessPage({ answers, view, consumption, fagerstrom, evaluatedAt, dispatch }) {
  const stage = classifyReadiness(answers)
  const result = readinessStages[stage]
  const question = readinessQuestions[view]
  const warnings = readinessConflicts(answers, consumption, new Date(), fagerstrom)
  const choose = (field, value) => {
    // Primero se guarda la respuesta; solo el cambio de pregunta se demora.
    dispatch({ type: 'answer', id: 'readiness', field, value })
    dispatch({ type: 'readinessNavigate', view: nextReadinessView(field, value) })
  }
  return <div className="readiness-flow">
    <h1 tabIndex={-1}>Disposición al cambio</h1>
    <p className="onboarding-note">Esta orientación describe tus respuestas de hoy; no es un diagnóstico ni limita tu acceso a contenidos. Usa solo datos ficticios en este prototipo.</p>
    {question ? <section className="onboarding-panel readiness-card" aria-labelledby="readiness-question">
      <p className="eyebrow">{view === 'situation' ? 'Tu situación' : view === 'intention' ? 'Tu intención' : 'Tu experiencia'}</p>
      <h2 id="readiness-question" data-onboarding-focus tabIndex={-1}>{question.title}</h2>
      <div className="readiness-options" role="group" aria-labelledby="readiness-question">
        {question.options.map(([value, label]) => <button type="button" key={value} className="readiness-option"
          aria-pressed={answers[view] === value} onClick={() => choose(view, value)}>
          <span>{label}</span><span className="readiness-selection" aria-hidden="true">{answers[view] === value ? '✓' : '›'}</span>
        </button>)}
      </div>
    </section> : <section className="onboarding-panel readiness-card readiness-result" aria-labelledby="readiness-result-title">
      <h2 id="readiness-result-title" data-onboarding-focus tabIndex={-1}>Conozcamos tu etapa</h2>
      <p className="readiness-stage">{result.label}</p>
      <p>{result.explanation}</p>
      {['action', 'maintenance'].includes(stage) && <p className="onboarding-note">Resultado provisional según el tiempo que indicas. Puedes registrar la fecha exacta de abandono, de forma opcional, en «Tu consumo».</p>}
      {evaluatedAt && <p className="onboarding-note">Evaluación guardada: <time dateTime={evaluatedAt}>{new Date(evaluatedAt).toLocaleDateString('es-CL', { timeZone: 'America/Santiago' })}</time>.</p>}
      <Button disabled={stage === 'indeterminate'} onClick={() => dispatch({ type: 'completeAssessment', id: 'readiness', evaluatedAt: new Date().toISOString() })}>Completar</Button>
      {stage === 'indeterminate' && <Button variant="easy" onClick={() => dispatch({ type: 'readinessNavigate', view: 'situation' })}>Revisar mis respuestas</Button>}
    </section>}
    {warnings.length > 0 && <aside className="readiness-warning" role="status">
      <h2>Revisa tus datos</h2>
      <ul>{warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>
      <p>La orientación se basa en lo que respondiste aquí. Revisa las diferencias antes de utilizarla; no corregiremos otros formularios automáticamente.</p>
    </aside>}
  </div>
}
