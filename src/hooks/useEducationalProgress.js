import { useModuleSimulation } from '../state/moduleSimulation'
import { educationalProgress } from '../state/educationalProgress'

export default function useEducationalProgress(realProgress) {
  const simulation = useModuleSimulation()
  return educationalProgress(realProgress, import.meta.env.DEV && simulation.enabled ? simulation : null)
}
