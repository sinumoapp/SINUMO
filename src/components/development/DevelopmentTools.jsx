import ModuleLab from './ModuleLab'
import AchievementLab from './AchievementLab'
import StreakLab from './StreakLab'
import HistoricalRecordsLab from './HistoricalRecordsLab'
import { historicalDataset } from './historicalRecords'
import { ProgressPreviewContext } from '../../state/progressPreviewContext'
import { serializeDateOnly } from '../../utils/dateOnly'
import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import Onboarding from '../../pages/Onboarding'
import { createOnboardingState } from '../../state/onboarding'
import { createDevelopmentPreview, developmentPreviewReducer, previewPages } from '../../state/developmentPreview'
import '../../styles/development.css'

function DeveloperDialog({ storage, previewing, historical, onHistoricalChange, onDismiss, onPreview, onReset }) {
  const dialog = useRef(null), resetting = useRef(false)
  const [page, setPage] = useState('process')
  const [confirmReset, setConfirmReset] = useState(false)
  const [acknowledged, setAcknowledged] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const element = dialog.current, opener = document.activeElement, overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    element.showModal(); element.querySelector('button')?.focus()
    return () => { element.close(); document.body.style.overflow = overflow; if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [])
  const dismiss = () => { if (!resetting.current) onDismiss() }
  const reset = async () => {
    if (!acknowledged || resetting.current) return
    resetting.current = true; setBusy(true); setError('')
    try { await storage.resetForDevelopment(); onReset() }
    catch (failure) { setError(failure.message || 'No se pudieron restablecer los datos.'); resetting.current = false; setBusy(false) }
  }
  const realStatus = storage.loadError ? `Lectura fallida: ${storage.loadError}` : !storage.ready ? 'Leyendo datos…' : storage.saveStatus === 'error' ? `Error de guardado: ${storage.saveError}` : storage.saveStatus === 'saving' ? 'Guardando…' : storage.saveStatus === 'saved' ? 'Guardado confirmado en este dispositivo.' : 'Todavía sin guardado confirmado.'
  return <dialog ref={dialog} className="dev-dialog" aria-labelledby="dev-panel-title" onCancel={event => { event.preventDefault(); dismiss() }}
    onClick={event => { if (event.target === event.currentTarget) {
      const rect = event.currentTarget.getBoundingClientRect()
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dismiss()
    } }}>
    <header><h2 id="dev-panel-title">MODO DESARROLLO</h2><button type="button" aria-label="Cerrar herramientas de desarrollo" disabled={busy} onClick={dismiss}>×</button></header>
    <p>Usa únicamente datos ficticios. Estas herramientas no están disponibles en producción.</p>
    {confirmReset ? <section className="dev-reset-confirm" aria-labelledby="dev-reset-title" aria-busy={busy}>
      <h3 id="dev-reset-title">¿Eliminar los datos locales de prueba de SINUMO?</h3>
      <p>Se borrarán perfil, evaluaciones, consumo, referencias, registros y progreso de SINUMO en este navegador. Esta acción no se puede deshacer. No afecta otras bases de datos.</p>
      <label><input type="checkbox" checked={acknowledged} disabled={busy} onChange={event => setAcknowledged(event.target.checked)} />Entiendo que se eliminarán los datos locales de SINUMO.</label>
      <button className="dev-danger" type="button" disabled={!acknowledged || busy} onClick={reset}>{busy ? 'Restableciendo…' : 'ELIMINAR DATOS DE PRUEBA'}</button>
      <button type="button" disabled={busy} onClick={() => { setConfirmReset(false); setAcknowledged(false); setError('') }}>Cancelar</button>
      {error && <p role="alert">No se reinició la aplicación. {error}</p>}
    </section> : <>
      <section className="dev-status" aria-label="Estado de persistencia">
        <h3>Persistencia</h3><p><strong>Aplicación real: IndexedDB.</strong> {realStatus}</p>
        <p><strong>Vista actual: {previewing ? 'solo memoria (previsualización).' : 'aplicación real, con guardado automático.'}</strong></p>
        <p>Onboarding real: {storage.state.onboarding.completed ? 'completado' : 'sin completar'}. Previsualizar no cambia este indicador.</p>
      </section>
      <ModuleLab />
      <AchievementLab realCelebrationActive={storage.achievementQueue.length > 0}/>
      {import.meta.env.DEV && <StreakLab realCelebrationActive={storage.streakQueue.length > 0} />}
      {import.meta.env.DEV && <HistoricalRecordsLab value={historical} onChange={onHistoricalChange} />}
      <section><h3>Previsualizar sin guardar</h3><p>Las respuestas y el perfil se copian a una sesión en memoria. Puedes probar los formularios; sus cambios se descartan al salir. No se aplican a los datos guardados.</p>
        <button type="button" disabled={!storage.ready} onClick={() => onPreview('process', true)}>Repetir onboarding</button>
        <label htmlFor="dev-page">Ir a una pantalla</label>
        <select id="dev-page" value={page} onChange={event => setPage(event.target.value)}>{previewPages.map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select>
        <button type="button" disabled={!storage.ready} onClick={() => onPreview(page, false)}>PREVISUALIZAR PANTALLA</button>
      </section>
      <section><h3>Modificar los datos guardados</h3><p>El laboratorio de módulos guarda su simulación DEV por separado. El restablecimiento confirmado elimina los datos locales de SINUMO.</p>
        <button className="dev-danger" type="button" disabled={!storage.ready || storage.resetting} onClick={() => setConfirmReset(true)}>Restablecer datos de prueba</button>
      </section>
    </>}
  </dialog>
}

export default function DevelopmentTools({ storage, onReset, children }) {
  const [panelOpen, setPanelOpen] = useState(false)
  const [previewing, setPreviewing] = useState(false)
  const [draft, dispatch] = useReducer(developmentPreviewReducer, undefined, createOnboardingState)
  const [session, setSession] = useState(0)
  const [historical, setHistorical] = useState({ enabled: false, records: [] })
  const today = serializeDateOnly(new Date())
  const simulatedData = useMemo(() => historicalDataset(historical.records, today), [historical.records, today])
  const source = useMemo(() => ({ enabled: historical.enabled, data: simulatedData }), [historical.enabled, simulatedData])
  const exit = () => { setPreviewing(false); window.scrollTo({ top: 0, behavior: 'instant' }) }
  const preview = (page, restart) => {
    if (!storage.ready) return
    if (!previewing || restart || draft.page === 'dashboard') {
      dispatch({ type: 'loadPreview', value: createDevelopmentPreview(storage.state, page) }); setSession(value => value + 1)
    } else dispatch({ type: 'navigate', page })
    setPreviewing(true); setPanelOpen(false)
  }
  return <ProgressPreviewContext value={source}>
    {previewing ? <div className="dev-preview">
      <aside className="dev-preview-banner"><strong>MODO DESARROLLO · PREVISUALIZACIÓN</strong><p>Solo memoria. No modifica el perfil, las respuestas ni el onboarding guardados.</p><button type="button" onClick={exit}>Salir de previsualización</button></aside>
      {draft.page === 'dashboard' ? <main className="screen"><section className="home-card"><h1>Fin de la previsualización</h1><p>No se ha modificado el onboarding real ni se han guardado estos cambios.</p><button className="button button--primary" type="button" onClick={exit}>VOLVER A LA APLICACIÓN</button></section></main>
        : <Onboarding key={session} state={draft} dispatch={dispatch} onMenu={exit} />}
    </div> : children}
    <button type="button" className="dev-tools-trigger" aria-haspopup="dialog" onClick={() => setPanelOpen(true)}>MODO DESARROLLO</button>
    {panelOpen && <DeveloperDialog storage={storage} previewing={previewing} historical={historical} onHistoricalChange={setHistorical} onDismiss={() => setPanelOpen(false)} onPreview={preview} onReset={onReset} />}
  </ProgressPreviewContext>
}
