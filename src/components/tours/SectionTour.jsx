import { CircleHelp } from 'lucide-react'
import NumoGuidedTour from './NumoGuidedTour'

// Presentation only: all sections use useGuidedTour and the same modal engine.
export default function SectionTour({ controller, tour, scopeRef, disabled = false }) {
  return <>
    <button type="button" className="home-tour-help section-tour-help" disabled={disabled} onClick={event => controller.start(true, event.currentTarget)} aria-label="Ver tutorial de esta sección con NUMO"><CircleHelp size={16} aria-hidden="true"/>Ver tutorial</button>
    {controller.active && <NumoGuidedTour tour={tour} scopeRef={scopeRef} openerRef={controller.openerRef} onFinish={controller.finish} onInterrupt={controller.interrupt}/>}
  </>
}
