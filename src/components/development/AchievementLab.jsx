import { useState } from 'react'
import AchievementToast from '../home/AchievementToast'
import { AchievementMedal } from '../home/Achievements'
import { achievementDefinitions } from '../../data/achievements'

const testAchievement = {
  id: 'dev-animation-test', title: '¡Prueba de celebración!',
  description: 'Este logro existe para probar las animaciones de SINUMO',
  icon: 'star', unlockedAppearance: { accent: '#7535c5', ribbon: '#ab69f5', gold: '#e9cc88' },
}

// Only imported by the DEV-only lazy panel. No persistence API is used here.
export default function AchievementLab({ realCelebrationActive }) {
  const [selected, setSelected] = useState(achievementDefinitions[0].id)
  const [speed, setSpeed] = useState('1')
  const [run, setRun] = useState(null)
  const [phase, setPhase] = useState('inactiva')
  const play = definition => {
    setPhase('apareciendo')
    setRun(previous => ({ sequence: (previous?.sequence ?? 0) + 1, definition, speed: Number(speed), active: true }))
  }
  return <section className="achievement-lab" aria-labelledby="achievement-lab-title">
    <h3 id="achievement-lab-title">LABORATORIO DE LOGROS</h3>
    <p>Solo memoria: las pruebas no desbloquean logros ni guardan notificaciones.</p>
    <div className="achievement-lab-stage">
      {run?.active && !realCelebrationActive ? <AchievementToast key={run.sequence} preview speed={run.speed} notification={{ id: `preview:${run.sequence}`, definition: run.definition, title: run.definition.title, message: run.definition.description }} onPhaseChange={setPhase} onDismiss={() => { setPhase('inactiva'); setRun(previous => ({ ...previous, active: false })) }}/> : <AchievementMedal definition={testAchievement}/>}
    </div>
    <button type="button" disabled={realCelebrationActive} onClick={() => play(testAchievement)}>Reproducir logro de prueba</button>
    <button type="button" disabled={!run || realCelebrationActive} onClick={() => play(run.definition)}>Reiniciar animación</button>
    <p className="achievement-lab-status" role="status">Estado: {phase}</p>
    {realCelebrationActive && <p>Espera a que termine la cola de logros reales.</p>}
    <label htmlFor="achievement-speed">Velocidad de la próxima reproducción</label>
    <select id="achievement-speed" value={speed} onChange={event => setSpeed(event.target.value)}><option value="0.5">0,5× · lenta</option><option value="1">1× · normal</option><option value="2">2× · rápida</option></select>
    <label htmlFor="achievement-preview">Medalla para previsualizar</label>
    <select id="achievement-preview" value={selected} onChange={event => setSelected(event.target.value)}>{achievementDefinitions.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select>
    <div className="achievement-lab-medals">{achievementDefinitions.map(item => <button key={item.id} type="button" aria-label={`Seleccionar ${item.title}`} aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}><AchievementMedal definition={item}/></button>)}</div>
    <button type="button" disabled={realCelebrationActive} onClick={() => play(achievementDefinitions.find(item => item.id === selected))}>Previsualizar animación</button>
  </section>
}
