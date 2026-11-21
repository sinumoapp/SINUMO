import AchievementToast from './components/home/AchievementToast'
import './styles/achievements.css'
import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import Intro from './components/Intro'
import ModeSelection from './pages/onboarding/ModeSelection'
import EasyOnboarding from './pages/onboarding/EasyOnboarding'
import Onboarding from './pages/Onboarding'
import useSinumoStore from './hooks/useSinumoStore'
import useTheme from './hooks/useTheme'
import useAppAudio from './hooks/useAppAudio'
import StorageNotice from './components/StorageNotice'
import './styles/home.css'

const DevelopmentTools = import.meta.env.DEV ? lazy(() => import('./components/development/DevelopmentTools')) : null

export default function App() {
  const [generation, setGeneration] = useState(0)
  return <Application key={generation} onReset={() => setGeneration(value => value + 1)} />
}

function Application({ onReset }) {
  const [screen, setScreen] = useState('intro')
  const [choosingMode, setChoosingMode] = useState(false)
  const [modeError, setModeError] = useState('')
  const modeLock = useRef(false)
  const onReady = useCallback((saved, preferences) => {
    if (saved.onboarding.completed || saved.page !== 'process' || ['normal', 'easy'].includes(preferences?.interfaceMode)) setScreen('enter')
  }, [])
  const storage = useSinumoStore(onReady)
  useTheme(storage.ready ? storage.data.preferences : undefined)
  useAppAudio(storage.ready ? storage.data.preferences : undefined)
  const { state: onboarding, dispatch } = storage
  const finishIntro = useCallback(() => setScreen('mode'), [])
  const openModeSelection = () => { setModeError(''); setScreen('mode') }
  const chooseMode = async interfaceMode => {
    if (modeLock.current) return
    modeLock.current = true
    setChoosingMode(true)
    setModeError('')
    try {
      await storage.setPreferences({ ...storage.data.preferences, interfaceMode })
      setScreen('enter')
    } catch (error) {
      setModeError(error.message || 'No se pudo guardar la modalidad. Inténtalo de nuevo.')
    } finally {
      modeLock.current = false
      setChoosingMode(false)
    }
  }
  let content
  if (!storage.ready) content = <main className="screen"><section className="home-card"><h1>SINUMO</h1>{storage.loadError ? <><p role="alert">No se pudieron abrir tus datos locales. {storage.loadError}</p><button type="button" className="button button--primary" onClick={storage.retryLoad}>Reintentar lectura</button></> : <p role="status">Cargando tus datos de SINUMO…</p>}</section></main>
  else if (screen === 'intro') content = <Intro onComplete={finishIntro} />
  else if (screen === 'mode') content = <ModeSelection onChoose={chooseMode} busy={choosingMode} error={modeError} />
  else content = <>{!onboarding.onboarding.completed && <StorageNotice storage={storage} />}
    {!onboarding.onboarding.completed && storage.data.preferences.interfaceMode === 'easy'
      ? <EasyOnboarding state={onboarding} dispatch={dispatch} onMode={openModeSelection} />
      : <Onboarding state={onboarding} dispatch={dispatch} storage={storage} onMode={openModeSelection} />}
  </>
  content = <>{content}{storage.achievementQueue[0] && <AchievementToast key={storage.achievementQueue[0].id} notification={storage.achievementQueue[0]} onDismiss={storage.dismissAchievement}/>}</>
  return import.meta.env.DEV ? <Suspense fallback={content}><DevelopmentTools storage={storage} onReset={onReset}>{content}</DevelopmentTools></Suspense> : content
}
