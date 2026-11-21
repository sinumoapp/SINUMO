import { normalizeTrustedContact } from '../utils/trustedContact.js'
import { instruments } from '../data/instruments.js'
import { classifyReadiness, updateReadinessAnswers, readinessEntryView } from './readiness.js'
import { limitNickname, normalizeProfile } from '../utils/profile.js'
import { getAvatar } from '../data/avatars.js'

export const assessmentIds = ['fagerstrom', 'richmond', 'readiness']
export const easyOnboardingFields = ['daily', 'startYear', 'price', 'packSize']

export function createOnboardingState() {
  return {
    page: 'process',
    easyStep: 0,
    answers: { fagerstrom: {}, richmond: {}, readiness: {} },
    results: { fagerstrom: null, richmond: null },
    completed: { fagerstrom: false, richmond: false, readiness: false },
    readinessView: 'situation',
    readinessStage: null,
    readinessEvaluatedAt: null,
    consumption: { daily: '', price: '', packSize: '20', startYear: '', stopped: '', quitDate: '' },
    consumptionCompleted: false,
    skipped: { process: false, consumption: false },
    profile: { avatarId: null, nickname: '', gender: null, trustedContact: null },
    onboarding: { completed: false, completedAt: null },
  }
}

const wholeNumber = (value, minimum) => /^\d+$/.test(String(value)) && Number.isSafeInteger(Number(value)) && Number(value) >= minimum

export function isInstrumentReady(instrument) {
  return Boolean(instrument?.approved && instrument.source && instrument.questions.length > 0 &&
    (!instrument.expectedQuestions || instrument.questions.length === instrument.expectedQuestions) &&
    instrument.questions.every(q => q.id && q.text && q.options?.length > 0 &&
      q.options.every(o => o.value !== undefined && o.label && Number.isFinite(o.score))))
}

export function isAssessmentValid(id, answers) {
  if (id !== 'readiness') {
    const instrument = instruments[id]
    return isInstrumentReady(instrument) && instrument.questions.every(q =>
      q.options.some(option => String(option.value) === answers[q.id]))
  }
  return classifyReadiness(answers) !== 'indeterminate'
}

export function classifyFagerstrom(score) {
  if (!Number.isInteger(score) || score < 0 || score > 10) return null
  if (score <= 2) return 'Dependencia muy baja'
  if (score <= 4) return 'Dependencia baja'
  if (score === 5) return 'Dependencia moderada'
  if (score <= 7) return 'Dependencia alta'
  return 'Dependencia muy alta'
}

export function scoreAssessment(id, answers) {
  if (!instruments[id] || !isAssessmentValid(id, answers)) return null
  const score = instruments[id].questions.reduce((sum, question) =>
    sum + question.options.find(option => String(option.value) === answers[question.id]).score, 0)
  return { score, classification: id === 'fagerstrom' ? classifyFagerstrom(score) : null }
}

// Fechas y años locales: evita que UTC adelante el día en Chile.
export function localDateString(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function consumptionErrors(values, now = new Date()) {
  const errors = {}
  if (!wholeNumber(values.daily, 0)) errors.daily = 'Ingresa una cantidad entera de 0 o más.'
  if (!wholeNumber(values.price, 1)) errors.price = 'Ingresa un precio en pesos chilenos mayor que 0.'
  if (!wholeNumber(values.packSize, 1)) errors.packSize = 'Ingresa una cantidad entera mayor que 0.'
  if (!wholeNumber(values.startYear, 1900) || Number(values.startYear) > now.getFullYear()) errors.startYear = 'Selecciona un año válido, sin años futuros.'
  if (values.stopped === 'yes' && values.quitDate) {
    const date = new Date(`${values.quitDate}T12:00:00`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.quitDate) || Number.isNaN(date.getTime()) ||
      localDateString(date) !== values.quitDate || values.quitDate > localDateString(now)) {
      errors.quitDate = 'Selecciona una fecha válida que no sea futura.'
    }
  }
  return errors
}

export function isConsumptionValid(values, now) {
  return Object.keys(consumptionErrors(values, now)).length === 0
}

export function canContinueProcess(state) {
  return assessmentIds.every(id => state.completed[id] && isAssessmentValid(id, state.answers[id]))
}

export function onboardingReducer(state, action) {
  switch (action.type) {
    case 'navigate':
      if (state.onboarding.completed) return { ...state, page: 'dashboard' }
      return { ...state, page: action.page, readinessView: action.page === 'readiness' ? readinessEntryView(state.answers.readiness, state.completed.readiness) : state.readinessView }
    case 'readinessNavigate':
      if (!['situation', 'intention', 'attempt24h', 'result'].includes(action.view)) return state
      return { ...state, readinessView: action.view }
    case 'answer': {
      if (!assessmentIds.includes(action.id)) return state
      if (action.id === 'readiness') {
        const answers = updateReadinessAnswers(state.answers.readiness, action.field, action.value)
        if (answers === state.answers.readiness) return state
        return { ...state, answers: { ...state.answers, readiness: answers }, completed: { ...state.completed, readiness: false }, readinessStage: null, readinessEvaluatedAt: null }
      }
      return {
        ...state,
        answers: { ...state.answers, [action.id]: { ...state.answers[action.id], [action.field]: action.value } },
        completed: { ...state.completed, [action.id]: false },
        results: instruments[action.id] ? { ...state.results, [action.id]: null } : state.results,
      }
    }
    case 'completeAssessment':
      if (!assessmentIds.includes(action.id) || !isAssessmentValid(action.id, state.answers[action.id])) return state
      if (action.id === 'readiness') {
        if (!action.evaluatedAt || Number.isNaN(Date.parse(action.evaluatedAt))) return state
        return { ...state, completed: { ...state.completed, readiness: true }, page: 'process', readinessStage: classifyReadiness(state.answers.readiness), readinessEvaluatedAt: action.evaluatedAt }
      }
      return {
        ...state, completed: { ...state.completed, [action.id]: true }, page: 'process',
        results: instruments[action.id] ? { ...state.results, [action.id]: scoreAssessment(action.id, state.answers[action.id]) } : state.results,
      }
    case 'continueProcess':
      return canContinueProcess(state) ? { ...state, page: 'consumption', skipped: { ...state.skipped, process: false } } : state
    case 'consumption':
      return { ...state, consumption: { ...state.consumption, [action.field]: action.value }, consumptionCompleted: false }
    case 'completeConsumption':
      return isConsumptionValid(state.consumption) ? { ...state, page: 'personalization', consumptionCompleted: true, skipped: { ...state.skipped, consumption: false } } : state
    case 'profile': {
      if (!['nickname', 'gender', 'avatarId'].includes(action.field)) return state
      if (action.field === 'avatarId' && action.value !== null && !getAvatar(action.value)) return state
      const value = action.field === 'nickname' ? limitNickname(action.value) : normalizeProfile({ [action.field]: action.value })[action.field]
      return { ...state, profile: { ...state.profile, [action.field]: value } }
    }
    case 'trustedContact':
      return { ...state, profile: { ...state.profile, trustedContact: normalizeTrustedContact(action.value) } }
    case 'continuePersonalization':
      return state.page === 'personalization' && !state.onboarding.completed
        ? { ...state, profile: normalizeProfile(state.profile), page: 'welcome' } : state
    case 'continueWelcome':
      return state.page === 'welcome' ? { ...state, page: 'trusted-contact' } : state
    case 'completeOnboarding':
      if (state.page !== 'trusted-contact' || state.onboarding.completed || !action.completedAt || Number.isNaN(Date.parse(action.completedAt))) return state
      return { ...state, page: 'dashboard', profile: normalizeProfile(state.profile), onboarding: { completed: true, completedAt: action.completedAt } }
    case 'backEasyOnboarding':
      return state.onboarding.completed || state.easyStep === 0 || action.step !== state.easyStep ? state : { ...state, easyStep: state.easyStep - 1 }
    case 'continueEasyOnboarding': {
      if (state.onboarding.completed || action.step !== state.easyStep) return state
      const field = easyOnboardingFields[state.easyStep]
      const now = new Date(action.at)
      if (!field || !Number.isFinite(now.getTime())) return state
      const optionalPack = field === 'packSize' && !state.consumptionCompleted && action.value === ''
      if (!optionalPack && (!wholeNumber(action.value, ['daily', 'startYear'].includes(field) ? 0 : 1) || Number(action.value) > 999999999999)) return state
      const value = field === 'startYear' ? String(now.getFullYear() - Number(action.value)) : String(action.value)
      if (field === 'startYear' && Number(value) < 1900) return state
      const consumption = { ...state.consumption, [field]: value }
      const knownPack = field === 'price' && state.consumptionCompleted && wholeNumber(consumption.packSize, 1)
      if (field !== 'packSize' && !knownPack) return { ...state, consumption, easyStep: state.easyStep + 1 }
      return {
        ...state, consumption, consumptionCompleted: isConsumptionValid(consumption, now),
        page: 'dashboard', profile: normalizeProfile(state.profile),
        onboarding: { completed: true, completedAt: now.toISOString() },
      }
    }
    case 'skip': {
      if (['personalization', 'welcome', 'trusted-contact', 'dashboard'].includes(state.page)) return state
      const stage = state.page === 'consumption' ? 'consumption' : 'process'
      return { ...state, page: stage === 'process' ? 'consumption' : 'personalization', skipped: { ...state.skipped, [stage]: true } }
    }
    default:
      return state
  }
}
