import { useId, useRef, useState } from 'react'
import { ArrowLeft, ChevronRight, Crown, Glasses, Shirt, Sparkles, Lock, Check, X, ShoppingBag } from 'lucide-react'
import Numo from '../Numo'
import AnimatedDialog from '../AnimatedDialog'
import NumonedaIcon from './NumonedaIcon'
import { NUMONEDA_REWARDS } from '../../data/numonedaEconomy'
import { numoCosmetics, usableCosmetic, cosmeticConflicts } from '../../data/numoCosmetics'
import '../../styles/numonedas.css'
import '../../styles/numo-dressing.css'

const empty = { balance: 0, transactions: [], inventory: [], purchases: [] }
const categories = [
  { id:'hat', label:'Sombrero', Icon:Crown },
  { id:'accessory', label:'Accesorios', Icon:Glasses },
  { id:'costume', label:'Disfraces', Icon:Shirt },
  { id:'special', label:'Especiales', Icon:Sparkles },
]

export default function NumoCorner({ wallet = empty, onPurchase, onEquip, onBack }) {
  const lock = useRef(false), helpOpener = useRef(null), tabs = useRef({})
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [help, setHelp] = useState(false)
  const [category, setCategory] = useState('hat'), [selectedId, setSelectedId] = useState(null), [previewId, setPreviewId] = useState(null)
  const id = useId(), currentCategory = categories.find(item => item.id === category)
  const items = numoCosmetics.filter(item => item.category === category)
  const selected = numoCosmetics.find(item => item.id === selectedId && item.category === category)
  const selectedOwned = wallet.inventory.find(item => item.id === selectedId)
  const preview = numoCosmetics.find(item => item.id === previewId && usableCosmetic(item))
  const equipped = wallet.inventory.filter(item => item.equipped).map(entry => numoCosmetics.find(item => item.id === entry.id)).filter(usableCosmetic)
  const appearance = preview ? [...equipped.filter(item => !cosmeticConflicts[preview.category].includes(item.category)), preview] : equipped
  const act = async (action, after) => {
    if (lock.current) return
    lock.current = true; setBusy(true); setError('')
    try { await action(); after?.() } catch (reason) { setError(reason.message || 'No pudimos guardar el cambio.') }
    finally { lock.current = false; setBusy(false) }
  }
  const changeCategory = value => { setCategory(value); setSelectedId(null); setPreviewId(null); setError('') }
  const selectItem = item => { if (!usableCosmetic(item) || busy) return; setSelectedId(item.id); setPreviewId(item.id); setError('') }
  return <section className="numo-corner numo-dressing">
    <header className="numo-dressing-header">
      <button type="button" className="numo-back" aria-label="Volver al inicio" onClick={onBack}><ArrowLeft aria-hidden="true"/></button>
      <h1 tabIndex={-1}>NUMO</h1>
      <div className="numo-wallet" aria-label={`Saldo: ${wallet.balance} NUMONEDAS`}><NumonedaIcon/><div><strong data-wallet-balance>{wallet.balance}</strong><span>NUMONEDAS</span></div></div>
    </header>
    <button ref={helpOpener} type="button" className="numo-help-button" aria-haspopup="dialog" aria-expanded={help} aria-controls={help ? `${id}-help` : undefined} onClick={() => setHelp(true)}><NumonedaIcon/><span>¿Cómo consigo NUMONEDAS?</span><ChevronRight size={18} aria-hidden="true"/></button>
    <div className="numo-dressing-shell">
      <section className="numo-digital-stage" aria-label="Vista previa de NUMO sobre su plataforma">
        <svg className="numo-digital-lines" viewBox="0 0 640 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M0 65h90l42 42v80M0 96h65l40 40v48m535-114h-90l-42 42v90m132-102h-62l-40 40v48M70 0v40l52 52m430-92v40l-52 52M0 280h72l55-55m513 55h-72l-55-55M155 380v-45l-40-40m370 85v-45l40-40"/><circle cx="132" cy="187" r="4"/><circle cx="508" cy="202" r="4"/><circle cx="105" cy="184" r="3"/><circle cx="538" cy="188" r="3"/></g></svg>
        <span className="numo-scene-label">{preview ? 'VISTA PREVIA' : 'TU ESTILO'}</span>
        {preview && <button type="button" className="numo-preview-cancel" aria-label="Cancelar vista previa" onClick={() => { setPreviewId(null); setSelectedId(null) }}><X size={18}/></button>}
        <div className="numo-stage-avatar"><Numo breathing={false}/>{appearance.map(item => <img key={item.id} className={`numo-cosmetic numo-cosmetic--${item.category}`} src={item.assetUrl} alt={item.name}/>)}</div>
        <div className="numo-platform" aria-hidden="true"><i/></div>
      </section>
      <div className="numo-category-bar" role="tablist" aria-label="Categorías de personalización" onKeyDown={event => {
        if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return
        event.preventDefault()
        const index = categories.findIndex(item => item.id === category)
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? categories.length-1 : (index+(event.key === 'ArrowRight' ? 1 : -1)+categories.length)%categories.length
        changeCategory(categories[next].id); tabs.current[categories[next].id]?.focus()
      }}>{categories.map(({id:categoryId,label,Icon}) => <button key={categoryId} ref={element => { tabs.current[categoryId] = element }} id={`${id}-${categoryId}`} type="button" role="tab" aria-selected={category === categoryId} aria-controls={`${id}-catalog`} tabIndex={category === categoryId ? 0 : -1} className={`numo-category ${category === categoryId ? 'is-active' : ''}`} onClick={() => changeCategory(categoryId)}><Icon aria-hidden="true"/><span>{label}</span></button>)}</div>
      <section id={`${id}-catalog`} className="numo-items-panel" role="tabpanel" aria-labelledby={`${id}-${category}`} tabIndex={0}>
        <div className="numo-items-heading"><h2>{currentCategory.label}</h2><span>{items.length} {items.length === 1 ? 'artículo' : 'artículos'}</span></div>
        <ul className="numo-items-grid" key={category}>{items.map(item => {
          const owned = wallet.inventory.find(entry => entry.id === item.id), available = usableCosmetic(item), Icon = currentCategory.Icon
          return <li key={item.id} className={`numo-item ${selectedId === item.id ? 'is-selected' : ''}`}>
            <button type="button" className="numo-item-preview" data-cosmetic-id={item.id} disabled={!available || busy} aria-pressed={selectedId === item.id} aria-label={`${item.name}. ${available ? owned?.equipped ? 'Equipado' : owned ? 'Adquirido' : 'Vista previa' : 'Futuro artículo. Recurso gráfico pendiente'}`} onClick={() => selectItem(item)}>
              <span className="numo-item-visual">{available ? <img src={item.assetUrl} alt={item.name}/> : <><Icon className="numo-item-placeholder" aria-hidden="true"/><Lock className="numo-item-lock" size={16} aria-hidden="true"/></>}</span>
              <strong>{item.name}</strong><span className="numo-item-state">{!available ? 'Próximamente' : owned?.equipped ? <><Check size={13} aria-hidden="true"/>Equipado</> : owned ? 'Adquirido' : `${item.price} NUMONEDAS`}</span>
            </button>
          </li>
        })}</ul>
        {!items.some(usableCosmetic) && <p className="numo-items-note">Los recursos gráficos de esta categoría están en preparación.</p>}
        {selected && usableCosmetic(selected) && <div className="numo-item-action" aria-live="polite"><div><strong>{selected.name}</strong><span>{selectedOwned ? selectedOwned.equipped ? 'En tu apariencia guardada' : 'En tu inventario' : `${selected.price} NUMONEDAS`}</span></div>{selectedOwned ? <button type="button" className="button button--primary" disabled={busy} onClick={() => act(() => onEquip(selected.id, !selectedOwned.equipped), () => setPreviewId(null))}>{selectedOwned.equipped ? 'Desequipar' : 'Equipar'}</button> : <button type="button" className="button button--primary" disabled={busy || wallet.balance < selected.price} onClick={() => act(() => onPurchase(selected.id))}>{wallet.balance < selected.price ? 'Saldo insuficiente' : 'Comprar'}</button>}</div>}
      </section>
    </div>
    {error && <p role="alert" className="numo-dressing-error">{error}</p>}
    <details className="numo-utility"><summary><ShoppingBag size={18} aria-hidden="true"/>Tu inventario<span>{wallet.inventory.length}</span></summary>{wallet.inventory.length ? <ul>{wallet.inventory.map(entry => { const item = numoCosmetics.find(value => value.id === entry.id); return <li key={entry.id}>{item?.name ?? 'Artículo guardado'} · {entry.equipped ? 'Equipado' : 'Adquirido'}{usableCosmetic(item) && <button type="button" onClick={() => { changeCategory(item.category); selectItem(item) }}>Ver artículo</button>}</li> })}</ul> : <p>Todavía no tienes artículos adquiridos.</p>}</details>
    <details className="numo-utility numoneda-history"><summary><NumonedaIcon/>Historial de NUMONEDAS</summary>{wallet.transactions.length ? <ol>{[...wallet.transactions].sort((a,b) => b.createdAt.localeCompare(a.createdAt)).map(entry => <li key={entry.id}><span>{entry.concept}</span><strong>{entry.type === 'earn' ? '+' : '−'}{entry.amount}</strong><time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleDateString('es-CL')}</time></li>)}</ol> : <p>Aún no hay transacciones.</p>}</details>
    {help && <AnimatedDialog id={`${id}-help`} className="numoneda-help-dialog" labelledBy={`${id}-help-title`} openerRef={helpOpener} initialFocus=".numo-help-close" onDismiss={() => setHelp(false)} dismissOutside>
      {({close}) => <><button type="button" className="numo-help-close" aria-label="Cerrar ayuda de NUMONEDAS" onKeyDown={event => { if (event.key === 'Tab') { event.preventDefault(); event.currentTarget.focus() } }} onClick={() => close()}><X size={20}/></button><h2 id={`${id}-help-title`}>¿Cómo consigo NUMONEDAS?</h2><ul>{Object.entries(NUMONEDA_REWARDS).map(([key,reward]) => <li key={key} aria-describedby={['activity','module'].includes(key) ? `${id}-education-note` : undefined}><span>{reward.label}:</span><strong>+{reward.amount}</strong></li>)}</ul><p id={`${id}-education-note`}>Disponible cuando se incorporen los contenidos educativos</p></>}
    </AnimatedDialog>}
  </section>
}
