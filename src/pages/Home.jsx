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
import ModulesPage from '../components/home/ModulesPage'
import SettingsPage from '../components/home/SettingsPage'
import NumoAdvicePage from '../components/home/NumoAdvicePage'
import DailyRecordDialog from '../components/home/DailyRecordDialog'
import PlaceholderSection from '../components/home/PlaceholderSection'
import useHomeClock from '../hooks/useHomeClock'
import usePageTransition from '../hooks/usePageTransition'
import useRetractableNavigation from '../hooks/useRetractableNavigation'
import useSosTransition from '../hooks/useSosTransition'
import { trackingSummary, referenceForDate } from '../state/tracking'
import { spaceGreeting } from '../utils/profile'
import '../styles/home.css'
import '../styles/home-navigation.css'
import '../styles/home-experience.css'

const MotivesGarden = lazy(() => import('../components/garden/MotivesGarden'))
const ProgressPage = lazy(() => import('../components/home/ProgressPage'))

export default function Home({ profile, consumption = {}, storage, phase = 'idle', busy = false, duration = 200 }) {
  const [section, setSection] = useState('home')
  const [progressTarget, setProgressTarget] = useState(null)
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
  const summary = trackingSummary(data.records, data.periods, data.metadata?.trackingStartedOn, clock.today)
  const sos = useSosTransition()
  const locked = busy || transition.busy || sos.active
  const navigation = useRetractableNavigation(section === 'home' && !locked && !drawerOpen && !notificationsOpen && !recordOpen)
  const navigate = (destination, onArrive) => {
    navigation.expand()
    setDrawerOpen(false); setNotificationsOpen(false)
    if (!busy && !sos.active && destination !== section) transition.navigate(() => { setSection(destination); if (destination === 'chart') setProgressTarget(null); onArrive?.() }, 200, 200)
  }
  const openSos = event => {
    if (locked || transition.isBusy() || section === 'sos') return
    sos.start(event); navigation.expand()
  }
  useEffect(() => {
    if (!locked) { window.scrollTo({ top: 0, behavior: 'instant' }); content.current?.querySelector('h1')?.focus() }
  }, [section, locked])
  const gardenActive = section === 'goals'
  const immersive = sos.active && sos.phase !== 'entering'
  return <><main className={`home-screen${section === 'chart' ? ' home-screen--progress' : ''}`} hidden={immersive || gardenActive} inert={immersive || gardenActive}>
    <div className="home-decoration home-decoration--top" aria-hidden="true" /><div className="home-decoration home-decoration--bottom" aria-hidden="true" />
    <div className="home-shell">
      <header className="home-header"><button ref={bellButton} type="button" className="notification-bell" disabled={locked} aria-label={unread ? "Notificaciones, tienes notificaciones sin leer" : "Notificaciones"} aria-haspopup="dialog" aria-expanded={notificationsOpen} onClick={() => { navigation.expand(); setDrawerOpen(false); setNotificationsOpen(true) }}><HomeIcon name="bell" />{unread && <span className="notification-dot" aria-hidden="true"/>}</button><img src={officialImages.wordmark} alt="SINUMO" /><ProfileAvatarButton profile={profile} buttonRef={avatarButton} expanded={drawerOpen} disabled={locked} onClick={() => { navigation.expand(); setNotificationsOpen(false); setDrawerOpen(true) }} /></header>
      <StorageNotice storage={storage} hideSaved />
      <div ref={content} className={`home-content onboarding-content--${busy ? phase : transition.phase}`} style={{ '--onboarding-transition-duration': `${busy ? duration : 200}ms` }} inert={locked} aria-busy={locked}>
        {section === 'home' ? <><h1 className="home-greeting" tabIndex={-1}>{spaceGreeting(profile)}</h1><HomeWidgets phrase={clock.phrase} summary={summary} reference={referenceForDate(data.periods, clock.today)} metadata={data.metadata} consumption={consumption} today={clock.today} todayConfirmed={data.records.some(record => record.date === clock.today && record.status === 'confirmed' && record.closed)} onRecord={event => { if (!locked && !transition.isBusy()) { recordOpener.current = event.currentTarget; setRecordOpen(true) } }} onProgress={target => { if (!locked && !transition.isBusy()) navigate('chart', () => setProgressTarget(target)) }} onAdvice={()=>{if(!locked&&!transition.isBusy()){setActiveTipId(clock.tip.id);navigate('numo', () => storage.openNumoTip(clock.tip.id).catch(() => {}))}}} /></>
            : section === 'chart' ? <Suspense fallback={<section className="home-card" role="status">Cargando tu progreso…</section>}><ProgressPage data={data} today={clock.today} initialSection={progressTarget} navigationReady={!locked} /></Suspense>
            : section === 'numo' ? <NumoAdvicePage tipId={activeTipId} stage={stage} favorites={data.favorites} onFavorite={storage.setFavorite} onOpenTip={id => { setActiveTipId(id); storage.openNumoTip(id).catch(() => {}) }} onHome={()=>navigate('home')}/>
            : section === 'modules' ? <ModulesPage onBack={() => navigate('home')} />
            : section === 'calendar' ? <ActivitiesCalendar today={clock.today} />
              : section === 'profile' ? <div className="home-profile-editor"><PersonalizationPage profile={profile} dispatch={storage.dispatch} editing onDone={() => navigate('home')} /></div>
                : section === 'achievements' ? <Achievements achievements={data.achievements} highlighted={highlighted}/>
                  : section === 'settings' ? <SettingsPage preferences={data.preferences} onSave={storage.setPreferences} onBack={() => navigate('home')} />
                    : section === 'easy' ? <section className="home-card easy-home-placeholder"><h1 tabIndex={-1}>SINUMO FÁCIL</h1><p>Estamos preparando una experiencia más sencilla y guiada.</p><span className="home-tag">CONTENIDO EN PREPARACIÓN</span><button type="button" className="button button--primary" onClick={() => navigate('home')}>Regresar a SINUMO normal</button></section>
                    : <PlaceholderSection section={section} />}
      </div>
    </div>
    <BottomNavigation section={section} onNavigate={navigate} onSos={openSos} disabled={locked || drawerOpen || notificationsOpen || recordOpen} collapsed={navigation.collapsed} onExpand={navigation.expand} sosActive={sos.active} />
    <SosTransition origin={sos.phase === 'entering' ? sos.origin : null} />
    {sos.phase === 'entering' && <button type="button" className="sos-close sos-close--entering" aria-label="Salir de SOS" onClick={sos.exit}>×</button>}
    {notificationsOpen && <NotificationsDrawer storage={storage} openerRef={bellButton} onDismiss={() => setNotificationsOpen(false)} onNavigate={(destination, achievementId) => { setHighlighted(achievementId); navigate(destination) }} />}
    {drawerOpen && <ProfileDrawer profile={profile} openerRef={avatarButton} onDismiss={() => setDrawerOpen(false)} onNavigate={navigate} />}
    {recordOpen && <DailyRecordDialog records={data.records} metadata={data.metadata} today={clock.today} onSave={storage.saveRecord} openerRef={recordOpener} onDismiss={() => setRecordOpen(false)} />}
    {storage.streakQueue?.[0] && <StreakCelebration key={storage.streakQueue[0].key} event={storage.streakQueue[0]} onComplete={storage.dismissStreak} />}
  </main>{gardenActive && <Suspense fallback={<main className="garden-loading" role="status">Tu jardín de motivos…</main>}><MotivesGarden navigationReady={!locked} onBack={() => navigate('home')} /></Suspense>}{immersive && <SosExperience process={sos}/>}</>
}
