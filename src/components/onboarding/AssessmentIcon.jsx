export default function AssessmentIcon({ kind }) {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'fagerstrom' && <><rect x="8" y="6" width="17" height="23" rx="2" /><path d="M13 4h7v5h-7zM12 15h9m-9 5h9m-9 5h6" /></>}
    {kind === 'richmond' && <path d="M16 28S3 20 3 11C3 3 12 2 16 9 20 2 29 3 29 11c0 9-13 17-13 17Z" />}
    {kind === 'readiness' && <><path d="M6 19h3v9H6zM14 12h3v16h-3zM22 5h3v23h-3z" fill="currentColor" stroke="none" /></>}
  </svg>
}
