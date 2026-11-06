import Button from '../Button'
import AnimatedDialog from '../AnimatedDialog'

export default function SkipDialog({ onDismiss, onConfirm, openerRef }) {
  return <AnimatedDialog className="skip-dialog" labelledBy="skip-title" describedBy="skip-message" openerRef={openerRef} onDismiss={onDismiss}>
    {({ close }) =>
    <div className="skip-dialog-content">
      <span className="skip-warning" aria-hidden="true">!</span>
      <h2 id="skip-title">¿Quieres saltar esta etapa?</h2>
      <p id="skip-message">Si saltas, no podremos calcular cuánto dinero has ahorrado, cuántos cigarrillos has evitado consumir ni ofrecerte algunas recomendaciones personalizadas.</p>
      <Button variant="easy" onClick={() => close()}>Volver</Button>
      <Button onClick={() => close(onConfirm)}>Saltar por ahora</Button>
    </div>
    }
  </AnimatedDialog>
}
