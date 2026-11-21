import { initializeWallet, loadWallet, rewardFirstMotive, purchaseCosmetic, equipCosmetic } from '../services/numonedaWallet'
import { readGarden } from '../services/motivesGarden'
import { saveGuidedTour } from '../services/indexedDb'
import { tourKey } from '../state/guidedTours'
import { normalizeTrustedContact } from '../utils/trustedContact'
import { saveTrustedContact } from '../services/indexedDb'
import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { createOnboardingState, easyOnboardingFields, onboardingReducer } from '../state/onboarding'
import { createOnboardingSnapshot } from '../services/onboardingPersistence'
import { clearSinumoTestData, loadLocalData, saveDailyRecord, saveOnboardingData, saveFavoriteTip, savePreferences, unlockAchievement, markNotificationRead, clearNotifications, saveTipOpenedEvidence } from '../services/indexedDb'
import { evaluateAchievements } from '../state/achievements'
import { normalizePreferences, preferenceErrors } from '../state/preferences'
import { clearThemeCache } from '../services/themeCache'
import { getNumoTip } from '../data/numoTips'
import { normalizeProfile } from '../utils/profile'
import { serializeDateOnly } from '../utils/dateOnly'
import { createReferencePeriod, prepareDailyRecord } from '../state/tracking'
import { acquireDataSession } from '../services/dataSession'
import { recoverIfNeeded } from '../services/backupRecoveryStartup'

export function restoreOnboarding(snapshot) {
  const initial = createOnboardingState()
  if (!snapshot) return initial
  if (snapshot.schemaVersion !== 1) throw new Error('Esta versión de los datos necesita una actualización de SINUMO.')
  const clinical = snapshot.clinical ?? {}
  const progress = snapshot.onboarding ?? {}
  const completed = progress.completed === true && Boolean(progress.completedAt)
  const pages = ['process', 'fagerstrom', 'richmond', 'readiness', 'consumption', 'personalization', 'welcome', 'trusted-contact']
  return {
    ...initial, answers: { ...initial.answers, ...clinical.answers }, results: { ...initial.results, ...clinical.results },
    completed: { ...initial.completed, ...clinical.completed }, readinessStage: clinical.readinessStage ?? null,
    readinessEvaluatedAt: clinical.readinessEvaluatedAt ?? null,
    readinessView: ['situation', 'intention', 'attempt24h', 'result'].includes(progress.readinessView) ? progress.readinessView : 'situation',
    consumption: { ...initial.consumption, ...snapshot.consumption?.values }, consumptionCompleted: snapshot.consumption?.completed === true,
    profile: normalizeProfile(snapshot.profile), onboarding: { completed, completedAt: completed ? progress.completedAt : null },
    skipped: { ...initial.skipped, ...progress.skipped }, page: completed ? 'dashboard' : pages.includes(progress.page) ? progress.page : 'process',
    easyStep: Number.isInteger(progress.easyStep) && easyOnboardingFields[progress.easyStep] ? progress.easyStep : initial.easyStep,
  }
}

function reducer(state, action) { return action.type === 'restoreLocalState' ? action.value : onboardingReducer(state, action) }

export default function useSinumoStore(onReady) {
  const [state, dispatch] = useReducer(reducer, undefined, createOnboardingState)
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [saveStatus, setSaveStatus] = useState('idle')
  const [saveError, setSaveError] = useState('')
  const [data, setData] = useState({ metadata: null, periods: [], records: [], favorites: [], preferences: normalizePreferences(), achievements: [], notifications: [], tours: {}, wallet: { balance: 0, transactions: [], inventory: [], purchases: [], educationProgress: [] } })
  const [coinQueue, setCoinQueue] = useState([])
  const [streakQueue, setStreakQueue] = useState([])
  const [achievementQueue, setAchievementQueue] = useState([])
  const [resetting, setResetting] = useState(false)
  const resetLock = useRef(false)
  const backupLock = useRef(false)
  const metadata = useRef(null), periods = useRef([]), queue = useRef(Promise.resolve()), pending = useRef(0)
  const failures = useRef(new Map())

  const enqueue = useCallback((task, key = 'onboarding') => {
    if (backupLock.current) return Promise.reject(new Error('Espera a que termine la operación de respaldo.'))
    if (resetLock.current) return Promise.reject(new Error('El restablecimiento está en curso.'))
    pending.current++
    setSaveStatus('saving')
    const promise = queue.current.catch(() => {}).then(task)
    queue.current = promise
    promise.then(() => {
      pending.current--
      failures.current.delete(key)
      if (pending.current === 0) {
        setSaveStatus(failures.current.size ? 'error' : 'saved')
        setSaveError(failures.current.size ? [...failures.current.values()][0].error : '')
      }
    }, error => {
      pending.current--
      failures.current.set(key, { task, error: error.message || 'No se pudieron guardar los datos.' })
      setSaveStatus('error'); setSaveError(error.message || 'No se pudieron guardar los datos.')
    })
    return promise
  }, [])

  const reconcileAchievements = useCallback(async (liveIds = [], presentation = null) => {
    const persisted = await loadLocalData()
    const existing = new Set(persisted.achievements.map(item => item.achievementId))
    for (const candidate of evaluateAchievements(persisted)) {
      if (existing.has(candidate.achievementId)) continue
      const knownDate = candidate.occurredAt ?? (liveIds.includes(candidate.achievementId) ? new Date().toISOString() : null)
      const result = await unlockAchievement(candidate.achievementId, knownDate ?? new Date().toISOString(), { dateKind: knownDate ? 'obtained' : 'recognized' })
      if (!result) continue
      setData(previous => ({ ...previous, achievements: [...previous.achievements.filter(item => item.id !== result.achievement.id), result.achievement], notifications: [result.notification, ...previous.notifications.filter(item => item.id !== result.notification.id)] }))
      if (presentation) presentation.push(result.notification)
      else setAchievementQueue(previous => [...previous, result.notification])
    }
  }, [])

  useEffect(() => {
    let active = true
    acquireDataSession().then(recoverIfNeeded).then(loadLocalData).then(async loaded => {
      let hasMotives = null
      try { hasMotives = readGarden().plants.length > 0 } catch { /* Preserve unreadable garden data. */ }
      await initializeWallet(hasMotives)
      const recovered = await rewardFirstMotive()
      const wallet = await loadWallet()
      if (!active) return
      const restored = restoreOnboarding(loaded.snapshot)
      const info = loaded.metadata ?? { profileCreatedAt: new Date().toISOString(), trackingStartedOn: null }
      metadata.current = info; periods.current = loaded.periods
      setData({ metadata: info, periods: loaded.periods, records: loaded.records, episodes: loaded.episodes, favorites: loaded.favorites, preferences: normalizePreferences(loaded.preferences), achievements: loaded.achievements, notifications: loaded.notifications, tours: loaded.tours, wallet })
      if (recovered.length) setCoinQueue(previous => [...previous, ...recovered])
      dispatch({ type: 'restoreLocalState', value: restored })
      setReady(true); setLoadError(''); onReady(restored, loaded.preferences)
    }).catch(error => { if (active) setLoadError(error.message || 'No se pudieron leer tus datos locales.') })
    return () => { active = false }
  }, [loadAttempt, onReady])

  useEffect(() => {
    if (!ready || resetLock.current) return
    const snapshot = createOnboardingSnapshot(state)
    enqueue(async () => {
      let info = metadata.current
      let references = periods.current
      if (state.onboarding.completed && !info.trackingStartedOn) {
        const start = serializeDateOnly(new Date(state.onboarding.completedAt))
        info = { ...info, trackingStartedOn: start }
        if (!references.length) {
          const baseline = !state.consumptionCompleted && (state.easyStep > 0 || state.skipped.consumption)
            ? { ...state.consumption, packSize: '' }
            : state.consumption
          references = [createReferencePeriod(baseline, start)]
        }
      }
      const rewards = await saveOnboardingData(snapshot, info, references)
      if (state.onboarding.completed) {
        const wallet = await loadWallet()
        setData(previous => ({ ...previous, wallet }))
      }
      if (rewards.length) setCoinQueue(previous => [...previous, ...rewards])
      await reconcileAchievements()
      metadata.current = info; periods.current = references
      setData(previous => ({ ...previous, metadata: info, periods: references }))
    }).catch(() => {})
  }, [state, ready, enqueue, resetting, reconcileAchievements])

  const saveRecord = async (values, confirmed, { deferCelebrations = false } = {}) => {
    if (backupLock.current) throw new Error('Espera a que termine la operación de respaldo.')
    const existing = data.records.find(record => record.date === values.date)
    const record = prepareDailyRecord(values, existing, data.periods, data.metadata, confirmed)
    const achievements = [], coins = []
    let increase = null, presented = false
    await enqueue(async () => {
      const event = await saveDailyRecord(record)
      increase ??= event.increase
      coins.push(...event.rewards)
      const wallet = await loadWallet()
      setData(previous => ({ ...previous, wallet }))
      setData(previous => ({ ...previous, records: [...previous.records.filter(item => item.date !== record.date), record].sort((a, b) => b.date.localeCompare(a.date)) }))
      await reconcileAchievements(['first-consumption-log', 'first-emotion-log', 'seven-recorded-days'], achievements)
    }, `daily:${record.date}`)
    const present = () => {
      if (presented) return
      presented = true
      if (coins.length) setCoinQueue(previous => [...previous, ...coins])
      if (increase) setStreakQueue(previous => [...previous, increase])
      if (achievements.length) setAchievementQueue(previous => [...previous, ...achievements])
    }
    if (deferCelebrations) return { record, present }
    present()
    return record
  }
  const guardedDispatch = useCallback(action => { if (!resetLock.current && !backupLock.current) dispatch(action) }, [])
  const setPreferences = async value => {
    const error = preferenceErrors(value)
    if (error) throw new Error(error)
    const preferences = normalizePreferences(value)
    await enqueue(async () => {
      await savePreferences(preferences)
      setData(previous => ({ ...previous, preferences }))
    }, 'preferences')
  }
  const setFavorite = async (id, selected) => {
    if (!getNumoTip(id)) throw new Error('Este consejo no está disponible.')
    await enqueue(async () => {
      await saveFavoriteTip(id, selected)
      setData(previous => ({ ...previous, favorites: selected ? [...new Set([...previous.favorites, id])] : previous.favorites.filter(item => item !== id) }))
      await reconcileAchievements(selected ? ['first-numo-favorite'] : [])
    }, `favorite:${id}`)
  }
  const openNumoTip = id => {
    if (!getNumoTip(id)) return Promise.resolve()
    return enqueue(async () => {
      await saveTipOpenedEvidence(id)
      await reconcileAchievements()
    }, 'numo:first-open')
  }
  const resetForDevelopment = import.meta.env.DEV ? async () => {
    if (backupLock.current) throw new Error('Espera a que termine la operación de respaldo.')
    if (resetLock.current) throw new Error('El restablecimiento ya está en curso.')
    if (!ready) throw new Error('Espera a que termine la lectura de los datos antes de restablecerlos.')
    resetLock.current = true; setResetting(true)
    try {
      // Las escrituras previas terminan antes del borrado. No pueden repoblarlo después.
      await queue.current.catch(() => {})
      await clearSinumoTestData()
      clearThemeCache()
      failures.current.clear()
      // App se remonta solo después de resolver esta promesa. El bloqueo continúa
      // hasta ese momento; ante un fallo se conserva el estado React existente.
    } catch (error) {
      resetLock.current = false; setResetting(false)
      throw error
    }
  } : undefined
  const setTourStatus = useCallback((tour, status) => enqueue(async () => {
    const record = await saveGuidedTour(tour, status)
    setData(previous => ({ ...previous, tours: { ...previous.tours, [tourKey(tour)]: record } }))
  }, `tour:${tourKey(tour)}`), [enqueue])
  const onMotiveCreated = useCallback(() => enqueue(async () => {
    const rewards = await rewardFirstMotive()
    const wallet = await loadWallet()
    setData(previous => ({ ...previous, wallet }))
    if (rewards.length) setCoinQueue(previous => [...previous, ...rewards])
  }, 'wallet:first-motive'), [enqueue])
  const runBackup = async (task, { reloading = false } = {}) => {
    if (backupLock.current || resetLock.current) throw new Error('Espera a que termine la operación actual.')
    backupLock.current = true
    let keepLocked = false
    try {
      await queue.current
      if (failures.current.size) throw new Error('Resuelve los errores de guardado antes de crear o restaurar un respaldo.')
      const result = await task()
      keepLocked = reloading
      return result
    } catch (error) {
      keepLocked = error.recoveryRequired === true
      throw error
    } finally { if (!keepLocked) backupLock.current = false }
  }
  return { runBackup, coinQueue, dismissCoins: id => setCoinQueue(previous => previous.filter(entry => entry.id !== id)), onMotiveCreated,
    purchaseCosmetic: id => enqueue(async () => { const wallet = await purchaseCosmetic(id); setData(previous => ({ ...previous, wallet })) }, `purchase:${id}`),
    equipCosmetic: (id, value) => enqueue(async () => { const wallet = await equipCosmetic(id, value); setData(previous => ({ ...previous, wallet })) }, `equip:${id}`),
    state, dispatch: guardedDispatch, ready, loadError, retryLoad: () => setLoadAttempt(value => value + 1), data, saveRecord,
    streakQueue, dismissStreak: key => setStreakQueue(previous => previous.filter(event => event.key !== key)),
    resetting, resetForDevelopment, setFavorite, setPreferences, achievementQueue, openNumoTip,
    setTourStatus,
    setTrustedContact: async value => {
      const contact = normalizeTrustedContact(value)
      if (value !== null && !contact) throw new Error('Revisa el nombre y el teléfono del contacto.')
      await enqueue(() => saveTrustedContact(contact), 'trusted-contact')
      guardedDispatch({ type: 'trustedContact', value: contact })
    },
    dismissAchievement: () => setAchievementQueue(previous => previous.slice(1)),
    readNotification: id => enqueue(async () => {
      await markNotificationRead(id)
      setData(previous => ({ ...previous, notifications: previous.notifications.map(item => item.id === id ? { ...item, readAt: item.readAt ?? new Date().toISOString() } : item) }))
    }, `notification:${id}`),
    deleteNotifications: () => enqueue(async () => {
      await clearNotifications()
      setData(previous => ({ ...previous, notifications: [], tours: {}, wallet: { balance: 0, transactions: [], inventory: [], purchases: [], educationProgress: [] } }))
    }, 'notifications'),
    saveStatus, saveError, retrySave: () => { for (const [key, failure] of failures.current) enqueue(failure.task, key).catch(() => {}) } }
}
