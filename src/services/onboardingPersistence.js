// Contrato preparado para un futuro adaptador IndexedDB. Sin adaptador no se
// escribe ni se conserva nada fuera del estado React; no simula persistencia.
// adapter: { load: () => Promise<snapshot|null>, save: snapshot => Promise<void> }
export function createOnboardingPersistence(adapter = null) {
  if (adapter && (typeof adapter.load !== 'function' || typeof adapter.save !== 'function')) {
    throw new TypeError('El adaptador debe implementar load y save.')
  }
  return {
    enabled: Boolean(adapter),
    async load() { return adapter ? adapter.load() : null },
    async save(snapshot) {
      if (!adapter) return false
      await adapter.save(snapshot)
      return true
    },
  }
}

export function createOnboardingSnapshot(state) {
  return structuredClone({
    schemaVersion: 1,
    clinical: {
      answers: state.answers, results: state.results, completed: state.completed,
      readinessStage: state.readinessStage, readinessEvaluatedAt: state.readinessEvaluatedAt,
    },
    consumption: { values: state.consumption, completed: state.consumptionCompleted },
    profile: state.profile,
    onboarding: { ...state.onboarding, page: state.page, readinessView: state.readinessView, skipped: state.skipped, easyStep: state.easyStep },
  })
}
