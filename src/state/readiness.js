// Algoritmo de tabaquismo CPRC/DiClemente et al. (1991).
// Adaptaciones de interfaz y límite de seis meses: docs/readiness.md.
export const readinessStages = {
  precontemplation: { label: 'Precontemplación', explanation: 'Por ahora no estás pensando en dejar de fumar. Podemos comenzar explorando información a tu ritmo.' },
  contemplation: { label: 'Contemplación', explanation: 'Estás considerando realizar un cambio. Podemos ayudarte a explorar tus motivaciones y resolver dudas.' },
  preparation: { label: 'Preparación', explanation: 'Estás pensando en dejar de fumar pronto. Podemos ayudarte a organizar tus próximos pasos.' },
  action: { label: 'Acción', explanation: 'Ya comenzaste una etapa sin fumar. Podemos acompañarte a mantener tus avances.' },
  maintenance: { label: 'Mantenimiento', explanation: 'Llevas un tiempo importante sin fumar. Podemos ayudarte a consolidar tus hábitos.' },
  not_applicable: { label: 'No corresponde', explanation: 'Nos indicas que nunca has fumado. Este algoritmo de cesación tabáquica no corresponde a tu situación.' },
  indeterminate: { label: 'Indeterminada', explanation: 'No contamos con respuestas suficientes o coherentes para determinar una etapa. Puedes revisar tus respuestas, sin que tengamos que suponer una situación.' },
}

export const readinessQuestions = {
  situation: {
    title: '¿Cuál de estas opciones describe mejor tu situación actual con el cigarrillo?',
    options: [
      ['smoking', 'Actualmente fumo.'],
      ['quit_recent', 'Dejé de fumar hace menos de 6 meses.'],
      ['quit_long', 'Dejé de fumar hace 6 meses o más.'],
      ['never', 'Nunca he fumado.'],
    ],
  },
  intention: {
    title: '¿Estás pensando seriamente en dejar de fumar?',
    options: [
      ['thirty_days', 'Sí, dentro de los próximos 30 días.'],
      ['six_months', 'Sí, dentro de los próximos 6 meses, pero no durante los próximos 30 días.'],
      ['none', 'No tengo intención de dejar de fumar en los próximos 6 meses.'],
    ],
  },
  attempt24h: {
    title: 'Durante los últimos 12 meses, ¿has intentado dejar de fumar durante al menos 24 horas?',
    options: [['yes', 'Sí.'], ['no', 'No.']],
  },
}

export function classifyReadiness(answers = {}) {
  const { situation, intention, attempt24h } = answers
  if (situation === 'never') return intention || attempt24h ? 'indeterminate' : 'not_applicable'
  if (situation === 'quit_recent' || situation === 'quit_long') {
    if (intention || attempt24h) return 'indeterminate'
    return situation === 'quit_recent' ? 'action' : 'maintenance'
  }
  if (situation !== 'smoking') return 'indeterminate'
  if (intention === 'none' || intention === 'six_months') {
    if (attempt24h) return 'indeterminate'
    return intention === 'none' ? 'precontemplation' : 'contemplation'
  }
  if (intention === 'thirty_days') {
    if (attempt24h === 'yes') return 'preparation'
    if (attempt24h === 'no') return 'contemplation'
  }
  return 'indeterminate'
}

export function updateReadinessAnswers(answers, field, value) {
  if (!readinessQuestions[field]?.options.some(([id]) => id === value)) return answers
  if (field !== 'situation' && answers.situation !== 'smoking') return answers
  if (field === 'attempt24h' && answers.intention !== 'thirty_days') return answers
  if (answers[field] === value) return answers
  if (field === 'situation') return { situation: value }
  if (field === 'intention') return { situation: answers.situation, intention: value }
  return { ...answers, attempt24h: value }
}

export function nextReadinessView(field, value) {
  if (field === 'situation' && value === 'smoking') return 'intention'
  if (field === 'intention' && value === 'thirty_days') return 'attempt24h'
  return 'result'
}

export function previousReadinessView(view, answers) {
  if (view === 'situation') return null
  if (view === 'intention') return 'situation'
  if (view === 'attempt24h') return 'intention'
  if (answers.situation !== 'smoking') return 'situation'
  return answers.intention === 'thirty_days' ? 'attempt24h' : 'intention'
}

export function readinessEntryView(answers, completed) {
  if (completed) return 'result'
  if (!readinessQuestions.situation.options.some(([id]) => id === answers.situation)) return 'situation'
  if (answers.situation === 'smoking') {
    if (!readinessQuestions.intention.options.some(([id]) => id === answers.intention)) return 'intention'
    if (answers.intention === 'thirty_days' && !['yes', 'no'].includes(answers.attempt24h)) return 'attempt24h'
  }
  return 'result'
}

const dateString = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

// Avisos independientes: nunca corrigen formularios ni sustituyen una respuesta.
// daily es consumo HABITUAL y puede ser histórico: >0 no contradice ser exfumador.
export function readinessConflicts(answers, consumption, now = new Date(), fagerstrom = {}) {
  const warnings = []
  const { situation } = answers
  if (situation === 'smoking' && consumption.stopped === 'yes') warnings.push('Aquí indicas que actualmente fumas, pero en «Tu consumo» señalaste que ya dejaste de fumar. Revisa ambas respuestas.')
  if (['quit_recent', 'quit_long'].includes(situation) && consumption.stopped === 'no') warnings.push('Aquí indicas que dejaste de fumar, pero en «Tu consumo» señalaste que todavía no lo has dejado. Revisa ambas respuestas.')
  if (situation === 'never' && (Number(consumption.daily) > 0 || consumption.startYear || consumption.stopped === 'yes' || consumption.quitDate)) warnings.push('Indicas que nunca has fumado, pero «Tu consumo» contiene información de un consumo previo. Revisa los datos; no los cambiaremos automáticamente.')
  if (situation === 'never' && (fagerstrom.firstCigarette || ['elevenToTwenty', 'twentyToThirty', 'thirtyOneOrMore'].includes(fagerstrom.cigarettes))) warnings.push('Hay respuestas de Fagerström que describen consumo de cigarrillos, pero aquí indicas que nunca has fumado. Revisa tus respuestas en ambas evaluaciones.')
  if (['quit_recent', 'quit_long'].includes(situation) && consumption.stopped === 'yes' && consumption.quitDate) {
    const parsed = new Date(`${consumption.quitDate}T12:00:00`)
    if (Number.isNaN(parsed.getTime()) || dateString(parsed) !== consumption.quitDate || consumption.quitDate > dateString(now)) {
      warnings.push('La fecha de abandono registrada no es válida o es futura. Revisa «Tu consumo».')
    } else {
      const cutoff = new Date(now.getFullYear(), now.getMonth() - 6, 1, 12)
      const lastDay = new Date(cutoff.getFullYear(), cutoff.getMonth() + 1, 0).getDate()
      cutoff.setDate(Math.min(now.getDate(), lastDay))
      const sixMonthsOrMore = consumption.quitDate <= dateString(cutoff)
      if ((situation === 'quit_long') !== sixMonthsOrMore) warnings.push('El tiempo sin fumar elegido no coincide con la fecha de abandono de «Tu consumo». Revisa cuál de los datos necesitas corregir.')
    }
  }
  return warnings
}
