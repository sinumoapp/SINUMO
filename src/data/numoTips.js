import { motivationPhrases } from './motivation.js'

export const tipCategories = [
  ['motivation', 'Motivación'], ['habits', 'Conocer mis hábitos'], ['emotions', 'Emociones y tabaco'],
  ['preparation', 'Prepararme para dejar de fumar'], ['changes', 'Pequeños cambios'], ['maintenance', 'Mantener mis avances'],
]
const examples = [
  ['habits', ['precontemplation', 'contemplation'], 'Reconocer tus hábitos también es avanzar.', 'Observar tus rutinas puede ayudarte a describir tu experiencia, sin juzgarla.', 'Si quieres, identifica un momento del día en que sueles fumar.'],
  ['motivation', [], 'No hay una única manera de recorrer este proceso.', 'Puedes acercarte a la información con curiosidad y decidir qué te resulta útil hoy.', 'Elige una pregunta que te gustaría conversar con alguien de confianza.'],
  ['changes', [], 'Puedes comenzar por algo pequeño.', 'Una idea pequeña y concreta puede ser más fácil de explorar que una lista larga de tareas.', 'Piensa en un cambio cotidiano que te gustaría probar, sin exigirte completarlo.'],
  ['preparation', ['preparation'], 'Un próximo paso puede ser sencillo.', 'Si estás pensando en dejar de fumar pronto, puedes empezar a organizar tus preguntas y apoyos.', 'Anota una duda para conversar con tu equipo de salud.'],
  ['motivation', ['contemplation'], 'Tus razones merecen ser escuchadas.', 'Es posible tener motivos para cambiar y dudas al mismo tiempo. Puedes darles espacio a ambos.', 'Escribe, si te sirve, una razón propia para considerar un cambio.'],
  ['maintenance', ['action', 'maintenance'], 'Un día difícil no borra tu recorrido.', 'Puedes mirar lo ocurrido con amabilidad y pensar qué compañía o información te serviría.', 'Identifica a una persona con quien te gustaría conversar.'],
  ['changes', ['preparation', 'action'], 'Puedes elegir qué explorar hoy.', 'No necesitas convertir cada idea en una obligación. Escoge lo que tenga sentido para ti.', 'Elige una situación de tu rutina que quieras observar con más atención.'],
  ['emotions', [], 'Tu experiencia tiene lugar aquí.', 'No necesitas justificar lo que sientes. Nombrar una emoción es opcional y no explica por sí sola tu consumo.', 'Si quieres, ponle un nombre a cómo te sientes en este momento.'],
  ['habits', ['precontemplation', 'contemplation'], 'La curiosidad también tiene valor.', 'Describir cuándo y dónde fumas puede abrir preguntas sobre tus hábitos, sin sacar conclusiones automáticas.', 'Observa una situación habitual sin intentar cambiarla todavía.'],
  ['motivation', [], 'Puedes buscar compañía.', 'Este espacio no reemplaza una conversación con alguien de confianza o con tu equipo de salud.', 'Piensa a quién te gustaría pedir apoyo, si lo necesitas.'],
  ['emotions', ['contemplation', 'preparation'], 'Puedes darte un momento para reconocer lo que sientes.', 'Las emociones pueden variar durante el día. No hay una emoción correcta que debas elegir.', 'Elige una palabra para describir tu experiencia, o deja el registro sin emoción.'],
  ['habits', ['precontemplation'], 'Conocerte no exige decidir hoy.', 'Puedes explorar tus rutinas sin comprometerte a una fecha o a un cambio concreto.', 'Piensa qué te gustaría entender mejor de tu relación con el cigarrillo.'],
  ['maintenance', ['action', 'maintenance'], 'También puedes reconocer tus recursos.', 'Tus apoyos y aprendizajes forman parte de tu recorrido, aunque no todos los días se sientan iguales.', 'Recuerda una persona, lugar o actividad que haya sido importante para ti.'],
  ['maintenance', ['maintenance'], 'Tu recorrido merece una mirada amable.', 'Un momento difícil puede ser una ocasión para pedir apoyo. No necesitas resolverlo todo por tu cuenta.', 'Anota una forma de pedir compañía que te resulte cómoda.'],
  ['preparation', ['preparation', 'action'], 'No necesitas preparar todo a solas.', 'Puedes compartir tus planes y preguntas con personas que respeten tus decisiones.', 'Si quieres, elige con quién conversar sobre tus próximos pasos.'],
]

export const numoTips = examples.map(([category, stages, shortMessage, description, action], index) => ({
  id: `numo-${String(index + 1).padStart(3, '0')}`, title: motivationPhrases[index], shortMessage, description, action, category, stages, source: null, reviewed: false,
}))
export const getNumoTip = id => numoTips.find(tip => tip.id === id)
export const tipCategoryLabel = id => tipCategories.find(([key]) => key === id)?.[1] ?? 'General'
export function prioritizedTips(stage) {
  const known = ['precontemplation', 'contemplation', 'preparation', 'action', 'maintenance'].includes(stage)
  const rank = tip => known && tip.stages.includes(stage) ? 0 : !tip.stages.length ? 1 : 2
  return [...numoTips].sort((a, b) => rank(a) - rank(b))
}
export function homeTipsForStage(stage) {
  const tips = prioritizedTips(stage)
  return ['precontemplation', 'contemplation', 'preparation', 'action', 'maintenance'].includes(stage) ? tips : tips.filter(tip => !tip.stages.length)
}
