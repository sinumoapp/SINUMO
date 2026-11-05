import { useEffect, useRef } from 'react'
import Logo from '../components/Logo'
import Button from '../components/Button'
export default function AccessPage({ mode, onBack }) {
  const heading = useRef(null)
  useEffect(() => { heading.current?.focus() }, [])
  return <main className="screen screen-enter"><section className="access-content">
    <Logo />
    <div className="access-copy">
      <p className="eyebrow">PRÓXIMAMENTE</p>
      <h1 ref={heading} tabIndex={-1}>{mode === 'easy' ? 'SINUMO FÁCIL' : 'Entrar a SINUMO'}</h1>
      <p>{mode === 'easy' ? 'Este será el acceso a SINUMO FÁCIL.' : 'Este será el acceso principal a SINUMO.'}</p>
      <p>Esta pantalla está en preparación.</p>
    </div>
    <Button onClick={onBack}>Volver al menú</Button>
  </section></main>
}
