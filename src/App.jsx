import { useCallback, useReducer, useState } from 'react'
import Intro from './components/Intro'
import MainMenu from './pages/MainMenu'
import AccessPage from './pages/AccessPage'
import Onboarding from './pages/Onboarding'
import { createOnboardingState, onboardingReducer } from './state/onboarding'

export default function App() {
  const [screen, setScreen] = useState('intro')
  const [onboarding, dispatch] = useReducer(onboardingReducer, undefined, createOnboardingState)
  const finishIntro = useCallback(() => setScreen('menu'), [])
  const navigate = (destination) => {
    if (destination === 'enter') dispatch({ type: 'navigate', page: 'process' })
    setScreen(destination)
  }
  if (screen === 'intro') return <Intro onComplete={finishIntro} />
  if (screen === 'enter') return <Onboarding state={onboarding} dispatch={dispatch} onMenu={() => setScreen('menu')} />
  if (screen !== 'menu') return <AccessPage mode={screen} onBack={() => setScreen('menu')} />
  return <MainMenu onNavigate={navigate} />
}
