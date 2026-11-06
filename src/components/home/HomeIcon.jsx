export default function HomeIcon({ name }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name === 'home' && <path d="m3 11 9-8 9 8v10h-6v-7H9v7H3V11Z" />}
    {name === 'relax' && <><path d="M17 21v-4c5-4 3-13-4-14C5 2 2 9 5 13l-2 3h4v5" /><circle cx="13" cy="9" r="3" /><path d="M13 4V3m5 6h1m-6 5v1M8 9H7" /></>}
    {name === 'chart' && <path d="M4 21V11h4v10m2 0V4h4v17m2 0V8h4v13" />}
    {name === 'target' && <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>}
    {name === 'lock' && <><rect x="5" y="10" width="14" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" /></>}
    {name === 'calendar' && <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 2v6m10-6v6M3 11h18m-12 6 2 2 4-5" /></>}
    {name === 'star' && <path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z" />}
    {name === 'cigarette' && <><path d="m2 16 7-3 2 5-7 3-2-5Zm12-3 8 3-2 5-7-3 1-5ZM12 3v4m-6-2 2 3m10-3-2 3" /></>}
    {name === 'money' && <><path d="M4 7 16 2l2 5M3 7h17v14H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" /><path d="M20 12h-5v5h5" /><circle cx="17" cy="14.5" r=".5" /></>}
    {name === 'lungs' && <><path d="M12 3v10m0-4-4 4m4-4 4 4M8 7C5 6 2 12 2 17s5 4 7 2V9M16 7c3-1 6 5 6 10s-5 4-7 2V9" /></>}
    {name === 'timer' && <><circle cx="12" cy="14" r="8" /><path d="M12 6V2m-3 0h6m3 4 2-2m-8 10 4-4" /></>}
    {name === 'flame' && <path d="M12 2c2 7 7 8 7 14a7 7 0 0 1-14 0c0-3 2-6 4-8 0 4 1 5 2 5 2-3 2-6 1-11Z" />}
    {name === 'plus' && <path d="M12 5v14M5 12h14" />}
    {name === 'bell' && <><path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3Zm5 3h4" /></>}
    {name === 'siren' && <><path d="M6 19v-4a6 6 0 0 1 12 0v4M4 20h16M12 2v3M4 5l2 2m14-2-2 2" /></>}
    {name === 'medal' && <><circle cx="12" cy="15" r="6" /><path d="m7 10-4-8h6l3 7 3-7h6l-4 8m-5 2 1 2 2 .3-1.5 1.5.3 2-1.8-1-1.8 1 .3-2L9 14.3l2-.3 1-2Z" /></>}
    {name === 'settings' && <><path d="m10 3-1 3-3 1-3 3v4l3 3 3 1 1 3h4l1-3 3-1 3-3v-4l-3-3-3-1-1-3h-4Z" /><circle cx="12" cy="12" r="3" /></>}
  </svg>
}
