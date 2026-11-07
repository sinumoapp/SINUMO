export default function HomeIcon({ name }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name === 'accessibility' && <><circle cx="12" cy="4" r="2" /><path d="M3 8l9 2 9-2M12 10v5m0 0-5 7m5-7 5 7" /></>}
    {name === 'moon' && <path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z" />}
    {name === 'device' && <><rect x="5" y="2" width="14" height="20" rx="3" /><path d="M10 18h4" /></>}
    {name === 'volume' && <><path d="m11 4-6 5H2v6h3l6 5V4Zm5 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" /></>}
    {name === 'stethoscope' && <><path d="M4 3v6a5 5 0 0 0 10 0V3M4 4H2m12 0h2M9 14v3a4 4 0 0 0 8 0v-3" /><circle cx="18" cy="11" r="3" /></>}
    {name === 'brain' && <><path d="M12 5c-2-4-7-2-7 1-4 0-4 6-1 7-2 4 2 7 5 6 1 3 3 1 3-1V5Zm0 0c2-4 7-2 7 1 4 0 4 6 1 7 2 4-2 7-5 6-1 3-3 1-3-1M7 8l2 2m-4 4 3-1m9-5-2 2m4 4-3-1" /></>}
    {name === 'document' && <><path d="M5 3h10l4 4v14H5V3Zm10 0v5h4M8 12h8m-8 4h5" /></>}
    {name === 'check' && <path d="m5 12 4 4L19 6" />}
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
    {name === 'bookmark' && <path d="M6 3h12v18l-6-4-6 4V3Z"/>}
    {name === 'smile' && <><circle cx="12" cy="12" r="9"/><path d="M8 9h.01M16 9h.01M8 14c2 3 6 3 8 0"/></>}
    {name === 'zap' && <path d="m13 2-9 12h7l-1 8 10-13h-7l0-7Z"/>}
    {name === 'wind' && <path d="M3 8h11c4 0 4-6 0-6M3 12h15c4 0 4 6 0 6M3 16h7c4 0 4 6 0 6"/>}
    {name === 'cloud-rain' && <path d="M5 15a4 4 0 0 1 0-8 6 6 0 0 1 11-1 4.5 4.5 0 1 1 3 9M7 18l-1 3m7-3-1 3m7-3-1 3"/>}
    {name === 'sun' && <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/></>}
    {name === 'clock' && <><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></>}
    {name === 'circle-ellipsis' && <><circle cx="12" cy="12" r="9"/><path d="M7 12h.01M12 12h.01M17 12h.01"/></>}
    {name === 'help-circle' && <><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2m0 3h.01"/></>}
    {name === 'medal' && <><circle cx="12" cy="15" r="6" /><path d="m7 10-4-8h6l3 7 3-7h6l-4 8m-5 2 1 2 2 .3-1.5 1.5.3 2-1.8-1-1.8 1 .3-2L9 14.3l2-.3 1-2Z" /></>}
    {name === 'settings' && <><path d="m10 3-1 3-3 1-3 3v4l3 3 3 1 1 3h4l1-3 3-1 3-3v-4l-3-3-3-1-1-3h-4Z" /><circle cx="12" cy="12" r="3" /></>}
  </svg>
}
