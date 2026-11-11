import { learningPath } from '../data/modules.js'

// Both Home and the map use this projection. Simulation is explicitly opt-in
// by the DEV caller; real completions require the current content version.
export function educationalProgress(realProgress = [], simulation = null) {
  const simulated = simulation?.enabled === true
  const completed = new Set(learningPath.filter(node => simulated
    ? simulation.completed.includes(node.id)
    : realProgress.some(row => row.id === node.id && row.version === node.version)).map(node => node.id))
  const next = learningPath.find(node => !completed.has(node.id))
  const statusFor = node => completed.has(node.id) ? 'completed' : next?.id === node.id ? 'available' : 'locked'
  // Intermediate activities gate the next main module. Show that module as
  // locked until the same path prerequisites make it available.
  const target = learningPath.find(node => node.kind === 'module' && !completed.has(node.id)) ?? null
  return { simulated, statusFor, target, targetStatus: target ? statusFor(target) : 'completed' }
}
