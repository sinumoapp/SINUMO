import { useEffect, useRef } from 'react'
import { LayoutGrid, HandHeart } from 'lucide-react'
import '../../styles/easy.css'
import '../../styles/initial-mode.css'

const modes = [
  ['normal', 'SINUMO', 'Experiencia completa con módulos, jardín y herramientas de progreso', LayoutGrid],
  ['easy', 'SINUMO Fácil', 'Botones grandes, instrucciones sencillas y menos pasos', HandHeart],
]

export default function ModeSelection({ onChoose, busy, error }) {
  const heading = useRef(null)
  useEffect(() => { heading.current?.focus() }, [])
  return <main className="easy-screen initial-mode">
    <div className="easy-shell">
      <h1 ref={heading} tabIndex={-1}>¡Bienvenido a SINUMO!</h1>
      <p>¿Cómo prefieres utilizar la aplicación?</p>
      <div className="easy-actions initial-mode-options" aria-busy={busy}>
        {modes.map(([id, label, description, Icon]) => <button type="button" key={id} disabled={busy} onClick={() => onChoose(id)}>
          <Icon aria-hidden="true" />
          <span><strong>{label}</strong><small>{description}</small></span>
        </button>)}
      </div>
      <p>Puedes cambiar de modalidad cuando quieras sin perder tus datos</p>
      {busy && <p role="status">Guardando modalidad…</p>}
      {error && <p className="easy-panel" role="alert">{error}</p>}
    </div>
  </main>
}
