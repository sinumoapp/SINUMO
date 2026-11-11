export const learningModules = [
  { id: 'medical', title: 'Médico', icon: 'stethoscope', status: 'available' },
  { id: 'psychological', title: 'Psicología', icon: 'brain', status: 'locked' },
  { id: 'respiratory', title: 'Respiratorio', icon: 'lungs', status: 'locked' },
].map(module => ({ ...module, type: 'video', videoId: module.id, stage: 'precontemplation', area: module.id, videoUrl: null, subtitlesUrl: null, transcript: null, professional: null, version: 1, reviewed: false, availability: 'pending', completionPolicy: null }))
const activityIcons = ['star', 'document', 'volume', 'bookmark', 'relax', 'target']
export const learningPath = learningModules.flatMap((module, index) => [
  { ...module, kind: 'module' },
  ...[0, 1].map(offset => ({ id: `precontemplation-activity-${index * 2 + offset + 1}`, title: `Actividad ${index * 2 + offset + 1}`, icon: activityIcons[index * 2 + offset], kind: 'activity', type: 'activity', stage: 'precontemplation', activityComponent: null, version: 1, reviewed: false, availability: 'pending', completionPolicy: null, status: 'locked' })),
])
export const getEducationalContent = id => learningPath.find(node => node.id === id)
// A main node includes its circle, labels AND the 44px action below them.
// Sharing these dimensions with the SVG prevents following rows covering it.
export const moduleMapLayout = { rowHeight: 240, centerY: 60, x: [35,55,68,60,40,32,40,60,65] }
export const educationalStages = { precontemplation: { title: 'PRECONTEMPLACIÓN', subtitle: 'Explora estos primeros módulos a tu ritmo.' }, contemplation: { title: 'CONTEMPLACIÓN' }, preparation: { title: 'PREPARACIÓN' }, action: { title: 'ACCIÓN' }, maintenance: { title: 'MANTENIMIENTO' } }
export const moduleStates = { available: { label: 'Disponible', icon: 'star' }, locked: { label: 'Bloqueado', icon: 'lock' }, completed: { label: 'Completado', icon: 'check' } }
