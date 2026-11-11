export const TOUR_STATUSES = ['in-progress', 'completed', 'skipped']
export const tourKey = tour => `${tour.id}-v${tour.version}`

export function canAutoStartTour(tour, history = {}, enabled = true) {
  return enabled && !['completed', 'skipped'].includes(history[tourKey(tour)]?.status)
}

export function createTourRecord(tour, status, now = new Date()) {
  if (!/^[a-z][a-z0-9-]*$/.test(tour.id) || !Number.isSafeInteger(tour.version) || tour.version < 1 || !TOUR_STATUSES.includes(status)) throw new Error('Estado de tutorial no válido.')
  return { id: tour.id, version: tour.version, status, updatedAt: now.toISOString() }
}
