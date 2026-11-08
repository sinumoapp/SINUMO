import AchievementToast from './components/home/AchievementToast'
import './styles/achievements.css'
import { lazy, Suspense, useCallback, useState } from 'react'
import Intro from './components/Intro'
import MainMenu from './pages/MainMenu'
import AccessPage from './pages/AccessPage'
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
  const onReady = useCallback(saved => { if (saved.onboarding.completed || saved.page !== 'process') setScreen('enter') }, [])
  const storage = useSinumoStore(onReady)
  useTheme(storage.ready ? storage.data.preferences : undefined)
  useAppAudio(storage.ready ? storage.data.preferences : undefined)
  const { state: onboarding, dispatch } = storage
  const finishIntro = useCallback(() => setScreen('menu'), [])
  const navigate = (destination) => {
    if (destination === 'enter') dispatch({ type: 'navigate', page: onboarding.onboarding.completed ? 'dashboard' : 'process' })
    setScreen(destination)
  }
  let content
  if (!storage.ready) content = <main className="screen"><section className="home-card"><h1>SINUMO</h1>{storage.loadError ? <><p role="alert">No se pudieron abrir tus datos locales. {storage.loadError}</p><button type="button" className="button button--primary" onClick={storage.retryLoad}>Reintentar lectura</button></> : <p role="status">Cargando tus datos de SINUMO…</p>}</section></main>
  else if (screen === 'intro') content = <Intro onComplete={finishIntro} />
  else if (screen === 'enter') content = <>{onboarding.page !== 'dashboard' && <StorageNotice storage={storage} />}<Onboarding state={onboarding} dispatch={dispatch} storage={storage} onMenu={() => setScreen('menu')} /></>
  else if (screen !== 'menu') content = <AccessPage mode={screen} onBack={() => setScreen('menu')} />
  else content = <MainMenu onNavigate={navigate} />
  content = <>{content}{storage.achievementQueue[0] && <AchievementToast key={storage.achievementQueue[0].id} notification={storage.achievementQueue[0]} onDismiss={storage.dismissAchievement}/>}</>
  return import.meta.env.DEV ? <Suspense fallback={content}><DevelopmentTools storage={storage} onReset={onReset}>{content}</DevelopmentTools></Suspense> : content
}
