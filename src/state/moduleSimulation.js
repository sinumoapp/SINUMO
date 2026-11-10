import { useSyncExternalStore } from 'react'
import { learningPath } from '../data/modules'
const key = 'sinumo:dev:modules:v1'
const initial = { enabled: true, completed: [], pending: null, selected: 'medical', scroll: 0 }
function load() {
  if (!import.meta.env.DEV) return { ...initial, enabled: false }
  try {
    const value = JSON.parse(localStorage.getItem(key))
    const completed = []
    for (const node of learningPath) { if (!value?.completed?.includes(node.id)) break; completed.push(node.id) }
    return { ...initial, scroll: Number.isFinite(value?.scroll) ? Math.max(0, value.scroll) : 0, enabled: value?.enabled !== false, completed, pending: completed.length > 0 && completed.at(-1) === value?.pending ? value.pending : null, selected: learningPath.some(n => n.id === value?.selected) ? value.selected : 'medical' }
  } catch { return initial }
}
let snapshot = load()
const listeners = new Set()
const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener) }
export const useModuleSimulation = () => useSyncExternalStore(subscribe, () => snapshot)
export function updateModuleSimulation(action, id) {
  if (!import.meta.env.DEV) return false
  let next = snapshot
  const current = learningPath[snapshot.completed.length]
  if (action === 'position' && Number.isFinite(id)) next = { ...snapshot, scroll: Math.max(0, id) }
  if (action === 'reset') next = { ...initial }
  if (action === 'enable') next = { ...snapshot, enabled: id }
  if (action === 'select' && learningPath.some(n => n.id === id)) next = { ...snapshot, selected: id }
  if (action === 'complete') {
    if (!snapshot.enabled || current?.id !== id) return false
    next = { ...snapshot, completed: [...snapshot.completed, id], pending: id }
  }
  if (action === 'ack') next = { ...snapshot, pending: null }
  const changed = next !== snapshot
  snapshot = next
  try { localStorage.setItem(key, JSON.stringify(snapshot)) } catch { /* Restricted storage: the simulation remains in memory. */ }
  listeners.forEach(listener => listener())
  return changed
}
export function simulatedStatus(node, state) {
  if (!state.enabled) return node.status
  return state.completed.includes(node.id) ? 'completed' : learningPath[state.completed.length]?.id === node.id ? 'available' : 'locked'
}
export const demoRewards = { displayed: [{ type: 'numocoins', amount: 50, previewOnly: true }], granted: [], pendingDefinition: ['medals', 'accessories', 'other'] }
