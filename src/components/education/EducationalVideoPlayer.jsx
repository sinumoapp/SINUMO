import { useEffect, useId, useRef, useState } from 'react'
import { Film } from 'lucide-react'
import { educationalMediaUrl } from '../../utils/educationalMedia'
import '../../styles/educational-video.css'

export default function EducationalVideoPlayer({ videoId, title, videoUrl, subtitlesUrl, transcript, professional, availability = 'pending', reviewed = false, completionPolicy = null, onComplete, onBack, onSimulate, simulationEnabled = true, simulationCompleted = false, variant = 'normal' }) {
  const player = useRef(null), completionLock = useRef(false)
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [rate, setRate] = useState(1), [ended, setEnded] = useState(false)
  const id = useId(), source = educationalMediaUrl(videoUrl), captions = educationalMediaUrl(subtitlesUrl)
  const available = availability === 'available' && Boolean(source)
  useEffect(() => {
    const video = player.current
    if (!video) return
    const pause = () => { if (document.hidden) video.pause() }
    document.addEventListener('visibilitychange', pause)
    return () => { document.removeEventListener('visibilitychange', pause); video.pause(); video.removeAttribute('src'); video.load() }
  }, [source, available])
  const finish = async event => {
    setEnded(true)
    if (!reviewed || !completionPolicy?.reviewed || typeof completionPolicy.verify !== 'function' || !onComplete || completionLock.current) return
    const video = event.currentTarget
    const evidence = { videoId, duration: video.duration, currentTime: video.currentTime, ended: video.ended }
    try {
      if (!completionPolicy.verify(evidence)) return
      completionLock.current = true
      await onComplete(evidence)
    } catch { completionLock.current = false; setError('No pudimos acreditar el contenido. Inténtalo de nuevo.') }
  }
  return <section className="educational-player" data-video-id={videoId} aria-labelledby={`${id}-title`}>
    <div className="module-content-toolbar"><button type="button" className="modules-back" aria-label={variant==='easy'?'Volver a las áreas de aprendizaje':'Volver al camino de Precontemplación'} onClick={onBack}>← {variant==='easy'?'Volver a Aprender':'Volver'}</button>{import.meta.env.DEV && onSimulate && <button type="button" data-dev-complete className="module-complete-dev" disabled={!simulationEnabled || simulationCompleted} title={simulationEnabled ? 'Finalización de prueba, sin recompensas reales' : 'Activa la simulación en el laboratorio DEV'} onClick={onSimulate}>✓ Completar</button>}</div>
    <header><span className="educational-eyebrow">TU ESPACIO EDUCATIVO</span><h1 id={`${id}-title`} tabIndex={-1}>{title}</h1></header>
    <div className="educational-video-frame">
      {available ? <video key={`${videoId}:${source}`} ref={player} controls playsInline preload="metadata" src={source} crossOrigin={captions ? 'anonymous' : undefined} aria-label={title} aria-describedby={`${id}-help`} onLoadStart={() => setLoading(true)} onLoadedMetadata={event => { setLoading(false); setError(''); event.currentTarget.playbackRate = rate }} onCanPlay={() => setLoading(false)} onError={() => { setLoading(false); setError('No pudimos cargar el video. Revisa tu conexión o vuelve a intentarlo.') }} onEnded={finish}>
        {captions && <track kind="captions" src={captions} srcLang="es" label="Español" default/>}
        Tu navegador no admite este video. <a href={source}>Abrir el archivo de video</a>.
      </video> : <div className="educational-video-pending"><Film size={44} aria-hidden="true"/><strong>{variant==='easy'?'Este contenido estará disponible próximamente':'Video aún no incorporado'}</strong><span>Estamos esperando el contenido del equipo profesional.</span></div>}
    </div>
    <div className="educational-player-card">
      {available && <><p id={`${id}-help`}>Usa los controles del video para reproducir, pausar, avanzar, ajustar el volumen y abrir pantalla completa. En iOS también puedes usar los controles de tu dispositivo.</p><label className="educational-rate">Velocidad<select aria-label="Velocidad de reproducción" value={rate} onChange={event => { const value = Number(event.target.value); setRate(value); if (player.current) player.current.playbackRate = value }}>{[.75,1,1.25,1.5].map(value => <option key={value} value={value}>{value}x</option>)}</select></label>{loading && <p role="status">Cargando video…</p>}</>}
      {professional && <p>Profesional responsable: {professional.name || professional.role}</p>}
      {!reviewed && <p className="educational-note">Contenido pendiente de incorporación y revisión. No acredita progreso real.</p>}
      {error && <div role="alert"><p>{error}</p>{available && <button type="button" className="module-start" onClick={() => { setError(''); setLoading(true); player.current?.load() }}>Reintentar video</button>}</div>}
      {transcript && <details className="educational-transcript"><summary>Leer transcripción</summary><p>{transcript}</p></details>}
      {ended && !completionPolicy && <p role="status">Los criterios de finalización de este contenido todavía están por definir.</p>}
      {import.meta.env.DEV && onSimulate && <p className="educational-simulation">Simulación · El control superior no modifica tu progreso ni tu billetera real.</p>}
    </div>
  </section>
}
