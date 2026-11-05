// Motivos vectoriales basados en la referencia; son decorativos, no profesiones.
export default function CreditSymbol({ kind }) {
  return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'benjamin' && <><path d="M9 7v10a10 10 0 0 0 20 0V7M9 7h5m10 0h5M19 27v7a10 10 0 0 0 20 0v-9" /><circle cx="39" cy="21" r="4" /></>}
    {kind === 'felipe' && <><path d="M24 9c-5-7-13-2-12 4-7 0-9 9-4 13-4 6 0 13 6 12 1 7 10 7 10 1V9Zm0 0c5-7 13-2 12 4 7 0 9 9 4 13 4 6 0 13-6 12-1 7-10 7-10 1M13 14l4 4m-8 8h7m-2 12 3-6m18-18-4 4m8 8h-7m2 12-3-6M18 24v3m12-3v3" /></>}
    {kind === 'rodrigo' && <><rect x="6" y="15" width="36" height="27" rx="5" /><path d="M17 15V9h14v6M24 23v12m-6-6h12" /></>}
    {kind === 'anthony' && <><path d="M24 42S5 31 5 17C5 5 19 3 24 13 29 3 43 5 43 17c0 14-19 25-19 25Z" /><path d="M7 26h9l4-9 6 16 4-9h11" /></>}
  </svg>
}
