import { createContext } from 'react'

// The provider lives in the DEV-only lazy tools. Production has no provider,
// dataset, controls, or mechanism for activating a substitute source.
export const ProgressPreviewContext = createContext(null)
