import TrustedContact from '../components/TrustedContact'
import OnboardingLayout from '../components/onboarding/OnboardingLayout'
import ProcessPage from './onboarding/ProcessPage'
import InstrumentPage from './onboarding/InstrumentPage'
import ReadinessPage from './onboarding/ReadinessPage'
import ConsumptionPage from './onboarding/ConsumptionPage'
import WelcomePage from './onboarding/WelcomePage'
import PersonalizationPage from './onboarding/PersonalizationPage'
import ProvisionalDashboard from './ProvisionalDashboard'
import usePageTransition from '../hooks/usePageTransition'
import { onboardingReducer } from '../state/onboarding'
import { previousReadinessView } from '../state/readiness'
import '../styles/onboarding.css'
import '../styles/personalization.css'

export default function Onboarding({ state, dispatch, onMenu, onMode, storage }) {
  const { page } = state
  const { phase, busy, navigate, duration, isBusy } = usePageTransition()
  const change = (action) => {
    if (busy || isBusy()) return
    // Solo las acciones que cambian de página disparan un desvanecimiento.
    const next = onboardingReducer(state, action)
    const internal = page === 'readiness' && next.readinessView !== state.readinessView
    const profileTransition = [page, next.page].some(value => ['personalization', 'welcome', 'trusted-contact', 'dashboard'].includes(value))
    if (next.page !== page || internal) navigate(() => dispatch(action), internal || profileTransition ? 200 : undefined, page === 'readiness' || profileTransition ? 200 : 0)
    else dispatch(action)
  }
  const menu = () => navigate(onMode ?? onMenu)
  const back = () => {
    if (page === 'readiness') {
      const previous = previousReadinessView(state.readinessView, state.answers.readiness)
      change(previous ? { type: 'readinessNavigate', view: previous } : { type: 'navigate', page: 'process' })
    } else if (page === 'process') menu()
    else change({ type: 'navigate', page: page === 'trusted-contact' ? 'welcome' : page === 'welcome' ? 'personalization' : page === 'personalization' ? 'consumption' : 'process' })
  }
  if (page === 'dashboard') return <ProvisionalDashboard profile={state.profile} consumption={state.consumption} storage={storage} phase={phase} busy={busy} duration={duration} />
  return <OnboardingLayout page={page} phase={phase} busy={busy} duration={duration} focusKey={page === 'readiness' ? state.readinessView : page} onBack={back} onMode={onMode && menu} onSkip={() => change({ type: 'skip' })}>
    {page === 'process' && <ProcessPage state={state} dispatch={change} />}
    {(page === 'fagerstrom' || page === 'richmond') && <InstrumentPage id={page} answers={state.answers[page]} dispatch={change} />}
    {page === 'readiness' && <ReadinessPage answers={state.answers.readiness} view={state.readinessView} consumption={state.consumption} fagerstrom={state.answers.fagerstrom} evaluatedAt={state.readinessEvaluatedAt} dispatch={change} />}
    {page === 'consumption' && <ConsumptionPage values={state.consumption} dispatch={change} />}
    {page === 'personalization' && <PersonalizationPage profile={state.profile} dispatch={change} />}
    {page === 'welcome' && <WelcomePage profile={state.profile} onBegin={() => change({ type: 'continueWelcome' })} />}
    {page === 'trusted-contact' && <TrustedContact contact={state.profile.trustedContact} onSave={storage?.setTrustedContact ?? (value => dispatch({ type: 'trustedContact', value }))} onboarding onContinue={() => change({ type: 'completeOnboarding', completedAt: new Date().toISOString() })} />}
  </OnboardingLayout>
}
