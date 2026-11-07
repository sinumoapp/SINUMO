import { useEffect, useRef, useState } from 'react'
import { officialImages } from '../assets/officialImages'
import ProfileAvatarButton from '../components/home/ProfileAvatarButton'
import ProfileDrawer from '../components/home/ProfileDrawer'
import ActivitiesCalendar from '../components/home/ActivitiesCalendar'
import SosTransition from '../components/home/SosTransition'
import PersonalizationPage from './onboarding/PersonalizationPage'
import StorageNotice from '../components/StorageNotice'
import BottomNavigation from '../components/home/BottomNavigation'
import HomeIcon from '../components/home/HomeIcon'
import HomeWidgets from '../components/home/HomeWidgets'
import ModulesPage, { ModulePreview } from '../components/home/ModulesPage'
import SettingsPage from '../components/home/SettingsPage'
import NumoAdvicePage from '../components/home/NumoAdvicePage'
import DailyRecordPage from '../components/home/DailyRecordPage'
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

export default function Home({ profile, consumption = {}, storage, phase = 'idle', busy = false, duration = 200 }) {
  const [section, setSection] = useState('home')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [activeTipId, setActiveTipId] = useState(null)
  const [activeModuleId, setActiveModuleId] = useState(null)
  const avatarButton = useRef(null)
  const stage = storage?.state?.readinessStage ?? null
  const clock = useHomeClock(stage)
  const transition = usePageTransition()
  const content = useRef(null)
  const data = storage?.data ?? { metadata: null, periods: [], records: [] }
  const summary = trackingSummary(data.records, data.periods, data.metadata?.trackingStartedOn, clock.today)
  const sos = useSosTransition(() => setSection('sos'))
  const locked = busy || transition.busy || sos.active
  const navigation = useRetractableNavigation(section === 'home' && !locked && !drawerOpen)
  const navigate = destination => {
    navigation.expand()
    if (!busy && !sos.active && destination !== section) transition.navigate(() => setSection(destination), 200, 200)
  }
  const openSos = event => {
    if (locked || transition.isBusy() || section === 'sos') return
    navigation.expand(); sos.start(event)
  }
  useEffect(() => {
    if (!locked) { window.scrollTo({ top: 0, behavior: 'instant' }); content.current?.querySelector('h1')?.focus() }
  }, [section, locked])
  return <main className="home-screen">
    <div className="home-decoration home-decoration--top" aria-hidden="true" /><div className="home-decoration home-decoration--bottom" aria-hidden="true" />
    <div className="home-shell">
      <header className="home-header"><span className="home-header-spacer" aria-hidden="true"><HomeIcon name="bell" /></span><img src={officialImages.wordmark} alt="SINUMO" /><ProfileAvatarButton profile={profile} buttonRef={avatarButton} expanded={drawerOpen} disabled={locked} onClick={() => { navigation.expand(); setDrawerOpen(true) }} /></header>
      <StorageNotice storage={storage} />
      <div ref={content} className={`home-content onboarding-content--${busy ? phase : transition.phase}`} style={{ '--onboarding-transition-duration': `${busy ? duration : 200}ms` }} inert={locked} aria-busy={locked}>
        {section === 'home' ? <><h1 className="home-greeting" tabIndex={-1}>{spaceGreeting(profile)}</h1><HomeWidgets phrase={clock.phrase} summary={summary} reference={referenceForDate(data.periods, clock.today)} metadata={data.metadata} consumption={consumption} today={clock.today} todayConfirmed={data.records.some(record => record.date === clock.today && record.status === 'confirmed' && record.closed)} onRecord={() => navigate('record')} onAdvice={()=>{if(!locked&&!transition.isBusy()){setActiveTipId(clock.tip.id);navigate('numo')}}} /></>
          : section === 'record' ? <DailyRecordPage records={data.records} metadata={data.metadata} today={clock.today} onSave={storage.saveRecord} />
            : section === 'numo' ? <NumoAdvicePage tipId={activeTipId} stage={stage} favorites={data.favorites} onFavorite={storage.setFavorite} onOpenTip={setActiveTipId} onHome={()=>navigate('home')}/>
            : section === 'modules' ? <ModulesPage onBack={() => navigate('home')} onOpen={id => { if (!locked && !transition.isBusy()) { setActiveModuleId(id); navigate('module-preview') } }} />
            : section === 'module-preview' ? <ModulePreview moduleId={activeModuleId} onBack={() => navigate('modules')} />
            : section === 'calendar' ? <ActivitiesCalendar today={clock.today} />
              : section === 'profile' ? <div className="home-profile-editor"><PersonalizationPage profile={profile} dispatch={storage.dispatch} editing onDone={() => navigate('home')} /></div>
                : section === 'achievements' ? <section className="home-card"><h1 tabIndex={-1}>MIS LOGROS</h1><p>Próximamente podrás consultar tus logros en este espacio.</p></section>
                  : section === 'settings' ? <SettingsPage preferences={data.preferences} onSave={storage.setPreferences} onBack={() => navigate('home')} />
                    : section === 'easy' ? <section className="home-card easy-home-placeholder"><h1 tabIndex={-1}>SINUMO FÁCIL</h1><p>Estamos preparando una experiencia más sencilla y guiada.</p><span className="home-tag">CONTENIDO EN PREPARACIÓN</span><button type="button" className="button button--primary" onClick={() => navigate('home')}>Regresar a SINUMO normal</button></section>
                    : <PlaceholderSection section={section} records={data.records} metadata={data.metadata} today={clock.today} />}
      </div>
    </div>
    <BottomNavigation section={section} onNavigate={navigate} onSos={openSos} disabled={locked || drawerOpen} collapsed={navigation.collapsed} onExpand={navigation.expand} sosActive={sos.active} />
    <SosTransition origin={sos.effect} />
    {drawerOpen && <ProfileDrawer profile={profile} openerRef={avatarButton} onDismiss={() => setDrawerOpen(false)} onNavigate={navigate} />}
  </main>
}
