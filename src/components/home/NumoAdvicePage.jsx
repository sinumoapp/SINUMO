import { useEffect, useRef, useState } from 'react'
import Numo from '../Numo'
import HomeIcon from './HomeIcon'
import usePageTransition from '../../hooks/usePageTransition'
import { getNumoTip, prioritizedTips, tipCategories, tipCategoryLabel } from '../../data/numoTips'

export default function NumoAdvicePage({ tipId, stage, favorites = [], onFavorite, onOpenTip, onHome }) {
  const [view, setView] = useState('detail'), [category, setCategory] = useState('all')
  const [saving, setSaving] = useState(false), [error, setError] = useState(null)
  const savingLock = useRef(false), content = useRef(null)
  const motion = usePageTransition()
  const tip = getNumoTip(tipId)
  const saved = favorites.includes(tipId)
  const change = action => { if (!motion.isBusy()) motion.navigate(action, 200, 200) }
  const open = id => change(() => { onOpenTip(id); setView('detail'); setError(null) })
  const toggleFavorite = async () => {
    if (!tip || savingLock.current) return
    savingLock.current = true; setSaving(true); setError(null)
    try { await onFavorite(tip.id, !saved) } catch (failure) { setError({id:tip.id,selected:!saved,message:`No se guardó el cambio. ${failure.message}`}) }
    finally { savingLock.current = false; setSaving(false) }
  }
  useEffect(() => {
    if (!motion.busy) { window.scrollTo({ top: 0, behavior: 'instant' }); content.current?.querySelector('h1')?.focus() }
  }, [tipId, view, motion.busy])
  const tips = prioritizedTips(stage).filter(item => (view !== 'saved' || favorites.includes(item.id)) && (category === 'all' || category === item.category))
  return <div ref={content} className={`advice-page onboarding-content--${motion.phase}`} style={{ '--onboarding-transition-duration': '200ms' }} inert={motion.busy}>
    <button className="advice-back" type="button" onClick={onHome}>‹ Volver a Inicio</button>
    <h1 tabIndex={-1}>{view === 'detail' ? 'UN MOMENTO CON NUMO' : view === 'saved' ? 'MIS CONSEJOS GUARDADOS' : 'EXPLORAR CONSEJOS'}</h1>
    <p className="advice-review">Contenido de ejemplo provisional, pendiente de revisión profesional. No es contenido clínicamente aprobado ni reemplaza la atención del equipo de salud.</p>
    {view === 'detail' && tip ? <article className="home-card advice-detail" data-tip-id={tip.id}>
      <Numo breathing={false} /><span className="home-tag">{tipCategoryLabel(tip.category)}</span><h2>{tip.title}</h2>
      <p className="advice-short">{tip.shortMessage}</p><p>{tip.description}</p>
      <section className="advice-action"><h3>¿Qué puedes hacer hoy?</h3><p>{tip.action}</p><small>Es una invitación opcional, no una tarea obligatoria.</small></section>
      <button type="button" className="button button--easy advice-favorite" aria-pressed={saved} disabled={saving} onClick={toggleFavorite}><HomeIcon name="bookmark" />{saving ? 'Guardando…' : saved ? 'Quitar de favoritos' : 'Guardar en favoritos'}</button>
      {error?.id===tip.id && saved!==error.selected && <p className="home-error" role="alert">{error.message}</p>}
      <p className="home-sr-only" role="status">{saved ? 'Consejo guardado en favoritos.' : ''}</p>
    </article> : view !== 'detail' ? <>
      <label className="advice-filter">Categoría<select value={category} onChange={event => setCategory(event.target.value)}><option value="all">Todas las categorías</option>{tipCategories.map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label>
      <p className="home-help">Los consejos se ordenan según la etapa registrada, cuando está disponible. Puedes acceder a todos.</p>
      <div className="advice-list">{tips.map(item=><button className="home-card advice-list-item" type="button" key={item.id} data-tip-id={item.id} onClick={()=>open(item.id)}><span className="home-tag">{tipCategoryLabel(item.category)}</span><strong>{item.title}</strong><span>{item.shortMessage}</span>{favorites.includes(item.id)&&<span className="advice-saved-mark"><HomeIcon name="bookmark" /> Guardado</span>}</button>)}</div>
      {!tips.length&&<p className="home-card">{view==='saved'?'Aún no hay consejos guardados en esta categoría. Puedes explorar y elegir los que te acompañen.':'No hay consejos en esta categoría.'}</p>}
    </> : <p className="home-card">Este consejo no está disponible.</p>}
    <nav className="advice-actions" aria-label="Biblioteca de NUMO">
      {view!=='detail'&&tip&&<button className="button button--easy" type="button" onClick={()=>change(()=>setView('detail'))}>Volver al consejo</button>}
      <button className="button button--primary" type="button" onClick={()=>change(()=>{setCategory('all');setView('library')})}>Explorar consejos</button>
      <button className="button button--easy" type="button" onClick={()=>change(()=>{setCategory('all');setView('saved')})}>Mis consejos guardados</button>
    </nav>
  </div>
}
