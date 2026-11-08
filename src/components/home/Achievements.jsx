import HomeIcon from './HomeIcon'
import AchievementHint from './AchievementHint'
import { achievementDefinitions, getAchievement } from '../../data/achievements'

export function AchievementMedal({ achievementId, definition = getAchievement(achievementId) ?? achievementDefinitions[0], locked = false, animated = false }) {
  const colors = definition.unlockedAppearance
  return <span className={`achievement-medal${locked ? ' is-locked' : ''}${animated ? ' is-animated' : ''}`} style={{ '--medal-accent': colors.accent, '--medal-ribbon': colors.ribbon }} aria-hidden="true">
    <svg className="medal-art" viewBox="0 0 100 110"><path d="M24 6h20l14 35-20 9z" fill="var(--medal-ink)"/><path d="M56 6h20L62 50l-20-9z" fill="var(--medal-ribbon)"/><circle cx="50" cy="65" r="32" fill={colors.gold} stroke="var(--medal-ink)" strokeWidth="4"/><circle cx="50" cy="65" r="25" fill="var(--surface-soft)"/>
      <g fill="none" stroke="var(--medal-ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {definition.icon === 'profile-star' && <><circle cx="46" cy="57" r="6"/><path d="M35 76v-4a11 11 0 0 1 22 0v4"/><path d="m62 53 2 4 5 1-4 3 1 5-4-2-4 2 1-5-4-3 5-1z" fill={colors.gold}/></>}
        {definition.icon === 'notebook' && <><rect x="36" y="47" width="28" height="35" rx="4"/><path d="M42 47v35m4-16 5 5 9-11M33 54h5m-5 8h5m-5 8h5"/></>}
        {definition.icon === 'heart' && <><path d="M50 79 34 64c-10-13 8-22 16-10 8-12 26-3 16 10Z" fill="var(--medal-ribbon)"/><path d="M65 45v8m-4-4h8"/></>}
        {definition.icon === 'speech-star' && <><path d="M34 48h32v27H50l-10 7v-7h-6z"/><path d="m50 53 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill={colors.gold}/></>}
        {definition.icon === 'star' && <path d="m50 46 6 12 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill={colors.gold}/>}
        {definition.icon === 'bookmark-heart' && <><path d="M37 46h26v38l-13-7-13 7z"/><path d="M50 68 42 60c-4-6 4-10 8-4 4-6 12-2 8 4z" fill="var(--medal-ribbon)"/></>}
        {definition.icon === 'calendar-seven' && <><rect x="32" y="48" width="36" height="33" rx="4"/><path d="M32 57h36M41 44v8m18-8v8"/>{[0,1,2,3,4,5,6].map(i => <path key={i} d={`M${39 + i % 4 * 7} ${64 + Math.floor(i / 4) * 9}h.1`} strokeWidth="4"/>)}</>}
      </g><path d="m77 32 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill={colors.gold}/></svg>
    {(locked || animated) && <svg className="medal-lock" viewBox="0 0 40 44"><path className="lock-shackle" d="M11 21V13a9 9 0 0 1 18 0v8" fill="none" stroke="currentColor" strokeWidth="5"/><rect x="5" y="20" width="30" height="22" rx="6" fill="var(--surface)" stroke="currentColor" strokeWidth="3"/><path d="M20 28v7" stroke="currentColor" strokeWidth="3"/></svg>}
  </span>
}

export default function Achievements({ achievements = [], highlighted }) {
  const earnedFor = id => achievements.find(item => item.achievementId === id && item.unlocked)
  return <section className="achievements-page"><h1 className="achievements-title" tabIndex={-1}><span aria-hidden="true">✧ </span>Mis logros obtenidos<span aria-hidden="true"> ✧</span></h1>
    <p className="achievements-summary">{achievementDefinitions.filter(item => earnedFor(item.id)).length} de {achievementDefinitions.length} logros conseguidos</p>
    <div className="achievements-grid">{achievementDefinitions.map(definition => {
      const earned = earnedFor(definition.id)
      return <article key={definition.id} className={`home-card achievement-card${highlighted === definition.id ? ' achievement-highlight' : ''}`}>
        <AchievementHint definition={definition} earned={earned}><AchievementMedal definition={definition} locked={!earned}/><h2>{definition.title}</h2><span className="achievement-state">{earned ? <HomeIcon name="check"/> : <HomeIcon name="lock"/>}{earned ? 'Desbloqueado' : 'Bloqueado'}</span></AchievementHint>
      </article>
    })}</div>
  </section>
}
