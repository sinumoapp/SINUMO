import Button from '../../components/Button'
import InstrumentQuestion from '../../components/onboarding/InstrumentQuestion'
import { instruments } from '../../data/instruments'
import { isAssessmentValid } from '../../state/onboarding'
import '../../styles/instruments.css'

export default function InstrumentPage({ id, answers, dispatch }) {
  const instrument = instruments[id]
  return <div className="instrument-page">
    <header className="instrument-heading">
      <h1 tabIndex={-1}>{instrument.title.toLocaleUpperCase('es')}</h1>
      <p>{id === 'fagerstrom' ? 'Con estas preguntas conoceremos un poco más sobre tu relación con el tabaco' : 'Con estas preguntas entenderemos qué tan motivado o motivada te encuentras para dejar de fumar'}</p>
      <p className="instrument-intro-note">Responde cada pregunta según tu experiencia</p>
    </header>
    <form className="onboarding-form instrument-form" onSubmit={event => { event.preventDefault(); dispatch({ type: 'completeAssessment', id }) }}>
      {instrument.questions.map((question, index) => <InstrumentQuestion key={question.id} question={question} index={index} value={answers[question.id]}
        onChange={value => dispatch({ type: 'answer', id, field: question.id, value })} />)}
      <Button type="submit" disabled={!isAssessmentValid(id, answers)}>Completar</Button>
    </form>
  </div>
}
