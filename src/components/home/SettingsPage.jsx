import TrustedContact from '../TrustedContact'
import { lazy, Suspense, useRef, useState } from 'react'
import { defaultPreferences, preferenceErrors, voices } from '../../state/preferences'
import HomeIcon from './HomeIcon'
import '../../styles/settings.css'

const modes = [
  ['light', 'sun', 'Claro', 'La identidad luminosa de SINUMO.'],
  ['dark', 'moon', 'Oscuro', 'Una paleta nocturna suave.'],
  ['system', 'device', 'Automático según el dispositivo', 'Sigue la apariencia de tu dispositivo.'],
  ['schedule', 'clock', 'Horario personalizado', 'Elige cuándo comenzar y terminar el modo oscuro.'],
]
const BackupSettings = lazy(() => import('../backup/BackupSettings'))

export default function SettingsPage({ preferences = defaultPreferences, onSave, onBack, contact, onSaveContact, runBackup, onEasy, modeBusy = false }) {
  const [draft, setDraft] = useState(preferences)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const lock = useRef(false)
  const change = patch => { setDraft(current => ({ ...current, ...patch })); setStatus(''); setError('') }
  const validation = preferenceErrors(draft)
  const save = async event => {
    event.preventDefault()
    if (lock.current || validation) return
    lock.current = true; setSaving(true); setError(''); setStatus('')
    try { await onSave(draft); setStatus('Preferencias guardadas y aplicadas.') }
    catch (reason) { setError(reason.message || 'No se pudieron guardar las preferencias. Inténtalo de nuevo.') }
    finally { lock.current = false; setSaving(false) }
  }
  return <section className="settings-page">
    <button type="button" className="settings-back" onClick={onBack}>← Atrás</button>
    <header><h1 tabIndex={-1}>CONFIGURACIÓN</h1><p>Adapta tu espacio SINUMO.</p></header>
    <section className="home-card settings-easy"><h2>SINUMO Fácil</h2><p>Cuatro accesos, botones grandes e instrucciones breves. Tus datos son los mismos.</p><button type="button" className="button button--primary" disabled={!onEasy||modeBusy||saving} onClick={onEasy}>Activar SINUMO Fácil</button></section>
    <TrustedContact contact={contact} onSave={onSaveContact}/>
    <Suspense fallback={<p role="status">Cargando respaldo y recuperación…</p>}><BackupSettings runBackup={runBackup}/></Suspense>
    <form className="settings-form" onSubmit={save}>
      <section className="home-card settings-tutorials" aria-labelledby="settings-tutorials-title">
        <h2 id="settings-tutorials-title">NUMO te acompaña</h2>
        <label className="settings-sound-toggle"><span><strong>Mostrar tutoriales automáticamente</strong><small>Los recorridos nuevos te presentan cada sección. Puedes repetirlos desde «Ver tutorial» en Inicio, Mi jardín, Módulos y Mi progreso.</small></span><input type="checkbox" role="switch" name="autoTutorials" checked={draft.autoTutorials !== false} disabled={saving} onChange={event => change({ autoTutorials: event.target.checked })}/></label>
        <button type="submit" className="button button--primary" disabled={saving || Boolean(validation)}>{saving ? 'Guardando…' : 'Guardar tutoriales'}</button>
      </section>
      <section className="home-card settings-appearance">
      <fieldset disabled={saving}><legend>Apariencia</legend><p id="appearance-help">Elige una opción y pulsa Guardar apariencia para aplicarla en toda la aplicación.</p>
        <div className="settings-modes" role="radiogroup" aria-label="Tema de la aplicación" aria-describedby="appearance-help">{modes.map(([id, icon, label, help]) => <label key={id} className="settings-mode">
          <input type="radio" name="theme" value={id} checked={draft.theme === id} onChange={() => change({ theme: id })} />
          <span className="settings-mode-icon"><HomeIcon name={icon} /></span><span><strong>{label}</strong><small>{help}</small></span>
        </label>)}</div>
        {draft.theme === 'schedule' && <div className="settings-schedule"><p>El modo oscuro se activa entre estas horas, según la hora local de tu dispositivo. Fuera de ese intervalo se utiliza el modo claro.</p><label>Inicio del modo oscuro<input type="time" required value={draft.darkStart} onChange={event => change({ darkStart: event.target.value })} /></label><label>Término del modo oscuro<input type="time" required value={draft.darkEnd} onChange={event => change({ darkEnd: event.target.value })} /></label>{validation && <p role="alert">{validation}</p>}</div>}
      </fieldset>
      <button type="submit" className="button button--primary" disabled={saving || Boolean(validation)}>{saving ? 'Guardando…' : 'Guardar apariencia'}</button>
      </section>
      <section className="home-card settings-sound" aria-labelledby="settings-sound-title">
        <h2 id="settings-sound-title">Sonido y narración</h2>
        <label className="settings-sound-toggle"><span><strong>Sonidos y narraciones de SINUMO</strong><small>Se aplicará a los audios propios de la aplicación.</small></span><input type="checkbox" role="switch" checked={draft.soundEnabled} disabled={saving} onChange={event => change({ soundEnabled: event.target.checked })} /></label>
        <label className="settings-volume" htmlFor="sinumo-volume">Volumen de SINUMO <output htmlFor="sinumo-volume">{draft.volume}%</output></label>
        <input id="sinumo-volume" type="range" min="0" max="100" step="1" value={draft.volume} aria-valuetext={`${draft.volume}%`} disabled={saving} onChange={event => change({ volume: Number(event.target.value) })} />
        <p className="settings-audio-help">Este volumen solo afecta a SINUMO; no cambia el volumen general del dispositivo. {draft.soundEnabled ? 'Sonido habilitado.' : 'Sonido desactivado.'}</p>
        <p className="settings-audio-help">Todavía no hay archivos de audio disponibles. Puedes guardar tus preferencias; no se reproducirá ninguna demostración.</p>
        <fieldset className="settings-voices"><legend>Voces de SINUMO Fácil</legend><p>Próximamente podrás escuchar una muestra antes de elegir una voz.</p><div>{voices.map(voice => <label key={voice.id}><input type="radio" name="voice" value={voice.id} checked={draft.voiceId === voice.id} disabled /><span>{voice.label}<small>PRÓXIMAMENTE · Sin grabaciones disponibles</small></span></label>)}</div></fieldset>
        <button type="submit" className="button button--primary" disabled={saving || Boolean(validation)}>{saving ? 'Guardando…' : 'Guardar sonido y narración'}</button>
      </section>
      <p role="status" className="settings-status">{status}</p>{error && <p role="alert" className="home-error">{error}</p>}
    </form>
  </section>
}
