export default function SupportMessage({ onDismiss }) {
  return <aside className="support-message" role="status" aria-live="polite" aria-atomic="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 21S2 15 2 8c0-6 7-7 10-2 3-5 10-4 10 2 0 7-10 13-10 13Z" /></svg>
    <div><h2>¡Un nuevo capítulo!</h2><p>Ese día marcó el comienzo de una nueva etapa. Cada avance cuenta.</p></div>
    <button type="button" aria-label="Cerrar mensaje de acompañamiento" onClick={onDismiss}>×</button>
  </aside>
}
