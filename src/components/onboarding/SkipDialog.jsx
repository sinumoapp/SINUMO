import { useEffect, useRef } from 'react'
import Button from '../Button'

export default function SkipDialog({ onDismiss, onConfirm }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    const previousFocus = document.activeElement
    element.showModal()
    element.querySelector('button')?.focus()
    return () => {
      element.close()
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [])
  return <dialog ref={dialog} className="skip-dialog" aria-labelledby="skip-title" aria-describedby="skip-message"
    onCancel={event => { event.preventDefault(); onDismiss() }}>
    <div className="skip-dialog-content">
      <span className="skip-warning" aria-hidden="true">!</span>
      <h2 id="skip-title">¿Quieres saltar esta etapa?</h2>
      <p id="skip-message">Si saltas, no podremos calcular cuánto dinero has ahorrado, cuántos cigarrillos has evitado consumir ni ofrecerte algunas recomendaciones personalizadas.</p>
      <Button variant="easy" onClick={onDismiss}>Volver</Button>
      <Button onClick={onConfirm}>Saltar por ahora</Button>
    </div>
  </dialog>
}
