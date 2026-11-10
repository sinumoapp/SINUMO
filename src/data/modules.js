export const learningModules = [
  { id: 'medical', title: 'Médico', icon: 'stethoscope', status: 'available' },
  { id: 'psychological', title: 'Psicoeducación', icon: 'brain', status: 'locked' },
  { id: 'respiratory', title: 'Respiratorio', icon: 'lungs', status: 'locked' },
]
const activityIcons = ['star', 'document', 'volume', 'bookmark', 'relax', 'target']
export const learningPath = learningModules.flatMap((module, index) => [
  { ...module, kind: 'module' },
  ...[0, 1].map(offset => ({ id: `precontemplation-activity-${index * 2 + offset + 1}`, title: `Actividad ${index * 2 + offset + 1}`, icon: activityIcons[index * 2 + offset], kind: 'activity', status: 'locked' })),
])
export const educationalStages = { precontemplation: { title: 'PRECONTEMPLACIÓN', subtitle: 'Explora estos primeros módulos a tu ritmo.' }, contemplation: { title: 'CONTEMPLACIÓN' }, preparation: { title: 'PREPARACIÓN' }, action: { title: 'ACCIÓN' }, maintenance: { title: 'MANTENIMIENTO' } }
export const moduleStates = { available: { label: 'Disponible', icon: 'star' }, locked: { label: 'Bloqueado', icon: 'lock' }, completed: { label: 'Completado', icon: 'check' } }
