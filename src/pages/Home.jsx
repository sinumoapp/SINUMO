import NumonedaReward from '../components/numo/NumonedaReward'
import { CircleHelp } from 'lucide-react'
import NumoGuidedTour from '../components/tours/NumoGuidedTour'
import useGuidedTour from '../hooks/useGuidedTour'
import { homeTour } from '../data/guidedTours'
import Achievements from '../components/home/Achievements'
import NotificationsDrawer from '../components/home/NotificationsDrawer'
import '../styles/achievements.css'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { officialImages } from '../assets/officialImages'
import ProfileAvatarButton from '../components/home/ProfileAvatarButton'
import ProfileDrawer from '../components/home/ProfileDrawer'
import ActivitiesCalendar from '../components/home/ActivitiesCalendar'
import SosTransition from '../components/home/SosTransition'
import SosExperience from '../components/home/SosExperience'
import '../styles/sos.css'
import PersonalizationPage from './onboarding/PersonalizationPage'
import StorageNotice from '../components/StorageNotice'
import BottomNavigation from '../components/home/BottomNavigation'
import HomeIcon from '../components/home/HomeIcon'
import HomeWidgets from '../components/home/HomeWidgets'
import StreakCelebration from '../components/home/StreakCelebration'
import '../styles/streak.css'
import SettingsPage from '../components/home/SettingsPage'
import NumoAdvicePage from '../components/home/NumoAdvicePage'
import DailyRecordDialog from '../components/home/DailyRecordDialog'
import PlaceholderSection from '../components/home/PlaceholderSection'
import useHomeClock from '../hooks/useHomeClock'
import usePageTransition from '../hooks/usePageTransition'
import useRetractableNavigation from '../hooks/useRetractableNavigation'
import useSosTransition from '../hooks/useSosTransition'
import { trackingSummary, referenceForDate, dailyRecordsByDate, dailyRecordStatus } from '../state/tracking'
import { spaceGreeting } from '../utils/profile'
import '../styles/home.css'
import '../styles/home-navigation.css'
import '../styles/home-experience.css'

const EasyMode = lazy(() => import('../components/easy/EasyMode'))
const ModulesPage = lazy(() => import('../components/home/ModulesPage'))
const NumoCorner = lazy(() => import('../components/numo/NumoCorner'))
const MotivesGarden = lazy(() => import('../components/garden/MotivesGarden'))
const ProgressPage = lazy(() => import('../components/home/ProgressPage'))
const ignoreTourStatus = async () => {}

export default function Home({ profile, consumption = {}, storage, phase = 'idle', busy = false, duration = 200 }) {
  const [section, setSection] = useState('home')
  const [modeBusy, setModeBusy] = useState(false), [modeError, setModeError] = useState('')
  const modeLock = useRef(false)
  const [progressTarget, setProgressTarget] = useState(null)
  const [moduleTarget, setModuleTarget] = useState(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [recordOpen, setRecordOpen] = useState(false)
  const recordOpener = useRef(null)
  const [highlighted, setHighlighted] = useState(null)
  const bellButton = useRef(null)
  const unread = storage?.data?.notifications?.some(item => !item.readAt)
  const [activeTipId, setActiveTipId] = useState(null)
  const avatarButton = useRef(null)
  const stage = storage?.state?.readinessStage ?? null
  const clock = useHomeClock(stage)
  const transition = usePageTransition()
  const content = useRef(null)
  const data = storage?.data ?? { metadata: null, periods: [], records: [] }
  const easy = data.preferences?.interfaceMode === 'easy'
  const summary = trackingSummary(data.records, data.periods, data.metadata?.trackingStartedOn, clock.today)
  const sos = useSosTransition()
  const locked = busy || modeBusy || transition.busy || sos.active
  const homeScope = useRef(null)
  const tourEligible = !easy && section === 'home' && !locked && !drawerOpen && !notificationsOpen && !recordOpen && !storage?.achievementQueue?.length && !storage?.streakQueue?.length && !storage?.coinQueue?.length
  const tour = useGuidedTour({ tour: homeTour, scopeRef: homeScope, eligible: tourEligible, ready: Boolean(storage?.ready && storage.state.onboarding.completed && data.metadata?.trackingStartedOn && storage.saveStatus === 'saved'), history: data.tours, automatic: data.preferences?.autoTutorials !== false, onStatus: storage?.setTourStatus ?? ignoreTourStatus })
  const guidance = { ready: Boolean(storage?.ready && storage.state.onboarding.completed && storage.saveStatus === 'saved'), eligible: !easy && !locked && !drawerOpen && !notificationsOpen && !recordOpen && !storage?.achievementQueue?.length && !storage?.streakQueue?.length && !storage?.coinQueue?.length, history: data.tours, automatic: data.preferences?.autoTutorials !== false, onStatus: storage?.setTourStatus ?? ignoreTourStatus }
  const navigation = useRetractableNavigation(!easy && section === 'home' && !locked && !drawerOpen && !notificationsOpen && !recordOpen && !tour.active)
  const changeMode = async interfaceMode => {
    if (modeLock.current || busy || sos.active) return
    modeLock.current = true; setModeBusy(true); setModeError('')
    try {
      await storage.setPreferences({ ...data.preferences, interfaceMode })
      setDrawerOpen(false); setNotificationsOpen(false); setSection('home')
    } catch (failure) { setModeError(failure.message || 'No se pudo cambiar el modo. Intenta de nuevo.') }
    finally { modeLock.current = false; setModeBusy(false) }
  }
  const navigate = (destination, onArrive) => {
    if (destination === 'easy') { changeMode('easy'); return }
    navigation.expand()
    setDrawerOpen(false); setNotificationsOpen(false)
    if (!busy && !sos.active && destination !== section) transition.navigate(() => { setSection(destination); if (destination === 'chart') setProgressTarget(null); if (destination === 'modules') setModuleTarget(null); onArrive?.() }, 200, 200)
  }
  const openSos = event => {
    if (locked || transition.isBusy() || section === 'sos') return
    sos.start(event); navigation.expand()
  }
  useEffect(() => {
    if (!locked) { window.scrollTo({ top: 0, behavior: 'instant' }); content.current?.querySelector('h1')?.focus() }
  }, [section, locked, easy])
  const gardenActive = section === 'goals'
  const immersive = sos.active && sos.phase !== 'entering'
  const supportTransition = <><SosTransition origin={sos.phase === 'entering' ? sos.origin : null}/>{sos.phase === 'entering' && <button type="button" className="sos-close sos-close--entering" aria-label="Salir de SOS" onClick={sos.exit}>×</button>}</>
  const supportExperience = immersive && <SosExperience process={sos} contact={profile.trustedContact} onSaveContact={storage.setTrustedContact}/>
  if (easy) return <><Suspense fallback={<main className="screen" role="status">Cargando SINUMO Fácil…</main>}><EasyMode data={data} today={clock.today} onSave={storage.saveRecord} onSos={openSos} onNormal={() => changeMode('normal')} busy={modeBusy || busy || sos.active} hidden={immersive} error={modeError}/></Suspense>{supportTransition}{supportExperience}</>
  return <><main ref={homeScope} data-tour-section={section} className={`home-screen${section === 'chart' ? ' home-screen--progress' : ''}`} hidden={immersive || gardenActive} inert={immersive || gardenActive}>
    <div className="home-decoration home-decoration--top" aria-hidden="true" /><div className="home-decoration home-decoration--bottom" aria-hidden="true" />
    <div className="home-shell">
      <header className="home-header"><button ref={bellButton} type="button" className="notification-bell" disabled={locked} aria-label={unread ? "Notificaciones, tienes notificaciones sin leer" : "Notificaciones"} aria-haspopup="dialog" aria-expanded={notificationsOpen} onClick={() => { navigation.expand(); setDrawerOpen(false); setNotificationsOpen(true) }}><HomeIcon name="bell" />{unread && <span className="notification-dot" aria-hidden="true"/>}</button><img src={officialImages.wordmark} alt="SINUMO" /><ProfileAvatarButton profile={profile} buttonRef={avatarButton} expanded={drawerOpen} disabled={locked} onClick={() => { navigation.expand(); setNotificationsOpen(false); setDrawerOpen(true) }} /></header>
      <StorageNotice storage={storage} hideSaved />{modeError&&<p role="alert">{modeError}</p>}
      <div ref={content} className={`home-content onboarding-content--${busy ? phase : transition.phase}`} style={{ '--onboarding-transition-duration': `${busy ? duration : 200}ms` }} inert={locked} aria-busy={locked}>
        {section === 'home' ? <><h1 className="home-greeting" tabIndex={-1}>{spaceGreeting(profile)}</h1><button className="home-tour-help" type="button" disabled={locked} onClick={event => tour.start(true, event.currentTarget)} aria-label="Ver tutorial de Home con NUMO"><CircleHelp size={16} aria-hidden="true"/>Ver tutorial</button><HomeWidgets educationProgress={data.wallet?.educationProgress} onModules={id => { if (!locked && !transition.isBusy()) navigate('modules', () => setModuleTarget({ id })) }} streakCelebrating={Boolean(storage.streakQueue?.length)} phrase={clock.phrase} summary={summary} reference={referenceForDate(data.periods, clock.today)} metadata={data.metadata} consumption={consumption} today={clock.today} todayStatus={dailyRecordStatus(dailyRecordsByDate(data.records).get(clock.today), data.metadata?.trackingStartedOn, clock.today)} onRecord={event => { if (!locked && !transition.isBusy()) { recordOpener.current = event.currentTarget; setRecordOpen(true) } }} onProgress={target => { if (!locked && !transition.isBusy()) navigate('chart', () => setProgressTarget(target)) }} onAdvice={()=>{if(!locked&&!transition.isBusy()){setActiveTipId(clock.tip.id);navigate('numo', () => storage.openNumoTip(clock.tip.id).catch(() => {}))}}} /></>
            : section === 'chart' ? <Suspense fallback={<section className="home-card" role="status">Cargando tu progreso…</section>}><ProgressPage guidance={guidance} data={data} today={clock.today} initialSection={progressTarget} navigationReady={!locked} /></Suspense>
            : section === 'numo' ? <NumoAdvicePage tipId={activeTipId} stage={stage} favorites={data.favorites} onFavorite={storage.setFavorite} onOpenTip={id => { setActiveTipId(id); storage.openNumoTip(id).catch(() => {}) }} onHome={()=>navigate('home')}/>
            : section === 'numo-corner' ? <Suspense fallback={<p role="status">Cargando el espacio de NUMO...</p>}><NumoCorner wallet={data.wallet} onPurchase={storage.purchaseCosmetic} onEquip={storage.equipCosmetic} onBack={() => navigate('home')}/></Suspense>
            : section === 'modules' ? <Suspense fallback={<p role="status">Cargando el camino educativo...</p>}><ModulesPage guidance={guidance} initialTarget={moduleTarget?.id} mapOnly={Boolean(moduleTarget)} navigationReady={!locked} realProgress={data.wallet?.educationProgress} onBack={() => navigate('home')} /></Suspense>
            : section === 'calendar' ? <ActivitiesCalendar today={clock.today} />
              : section === 'profile' ? <div className="home-profile-editor"><PersonalizationPage profile={profile} dispatch={storage.dispatch} editing onDone={() => navigate('home')} /></div>
                : section === 'achievements' ? <Achievements achievements={data.achievements} highlighted={highlighted}/>
                  : section === 'settings' ? <SettingsPage onEasy={() => changeMode('easy')} modeBusy={modeBusy} runBackup={storage.runBackup} contact={profile.trustedContact} onSaveContact={storage.setTrustedContact} preferences={data.preferences} onSave={storage.setPreferences} onBack={() => navigate('home')} />

                    : <PlaceholderSection section={section} />}
      </div>
    </div>
    <BottomNavigation section={section} onNavigate={navigate} onSos={openSos} disabled={locked || drawerOpen || notificationsOpen || recordOpen} collapsed={navigation.collapsed} onExpand={navigation.expand} sosActive={sos.active} />
    {supportTransition}
    {notificationsOpen && <NotificationsDrawer storage={storage} openerRef={bellButton} onDismiss={() => setNotificationsOpen(false)} onNavigate={(destination, achievementId) => { setHighlighted(achievementId); navigate(destination) }} />}
    {drawerOpen && <ProfileDrawer profile={profile} openerRef={avatarButton} onDismiss={() => setDrawerOpen(false)} onNavigate={navigate} />}
    {recordOpen && <DailyRecordDialog records={data.records} metadata={data.metadata} today={clock.today} onSave={storage.saveRecord} openerRef={recordOpener} onDismiss={() => setRecordOpen(false)} />}
    {storage.streakQueue?.[0] && <StreakCelebration key={storage.streakQueue[0].key} event={storage.streakQueue[0]} onComplete={storage.dismissStreak} />}
  </main>{storage.coinQueue?.[0] && !storage.achievementQueue?.length && !storage.streakQueue?.length && !sos.active && !tour.active && !recordOpen && !drawerOpen && !notificationsOpen && <NumonedaReward key={storage.coinQueue[0].id} entry={storage.coinQueue[0]} onDismiss={storage.dismissCoins}/>}{tour.active && <NumoGuidedTour tour={homeTour} scopeRef={homeScope} openerRef={tour.openerRef} onFinish={tour.finish} onInterrupt={tour.interrupt}/>}{gardenActive && <Suspense fallback={<main className="garden-loading" role="status">Tu jardín de motivos…</main>}><MotivesGarden guidance={guidance} onMotiveCreated={storage.onMotiveCreated} navigationReady={!locked} onBack={() => navigate('home')} /></Suspense>}{supportExperience}</>
}
