// Recorrido visual provisional. Estos estados no representan progreso clínico.
export const learningModules = [
  { id: 'medical', title: 'Médico', icon: 'stethoscope', status: 'available' },
  { id: 'psychological', title: 'Psicológico', icon: 'brain', status: 'locked' },
  { id: 'respiratory', title: 'Respiratorio', icon: 'lungs', status: 'locked' },
]

export const moduleStates = {
  available: { label: 'Disponible · Vista previa', icon: 'star' },
  locked: { label: 'Bloqueado · Próximamente', icon: 'lock' },
  completed: { label: 'Completado', icon: 'check' },
}
