import { useRef, useState } from 'react'
import ProfileDrawer from './ProfileDrawer'
import AnimatedDialog from '../AnimatedDialog'
import { AchievementMedal } from './Achievements'

export default function NotificationsDrawer({ storage, openerRef, onDismiss, onNavigate }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const trash = useRef(null)
  const items = [...storage.data.notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const remove = async close => {
    if (busy) return
    setBusy(true); setError('')
    try { await storage.deleteNotifications(); close(() => setConfirming(false)) }
    catch (failure) { setError(failure.message) }
    finally { setBusy(false) }
  }
  return <ProfileDrawer notifications openerRef={openerRef} onDismiss={onDismiss} onNavigate={onNavigate}>
    {({ close }) => <>
      <h2 id="notifications-title">Notificaciones</h2>
      {error && <p role="alert">{error}</p>}
      <div className="notifications-list">{items.length ? items.map(item => <button className="notification-item" key={item.id} type="button" onClick={async () => {
        try { await storage.readNotification(item.id); close(item.achievementId ? 'achievements' : undefined, item.achievementId) }
        catch (failure) { setError(failure.message) }
      }}>
        <AchievementMedal achievementId={item.achievementId}/><span><strong>{item.title}</strong><span>{item.message}</span><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' })}</time>{!item.readAt && <span className="notification-unread">Sin leer</span>}</span>
      </button>) : <p>Todavía no tienes notificaciones</p>}</div>
      <button ref={trash} type="button" className="notifications-trash" aria-label="Eliminar notificaciones" disabled={!items.length} onClick={() => setConfirming(true)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg></button>
      {confirming && <AnimatedDialog className="notifications-confirm" labelledBy="delete-notifications-title" openerRef={trash} onDismiss={() => { if (!busy) setConfirming(false) }}>
        {({ close: closeModal }) => <><h2 id="delete-notifications-title">¿Eliminar notificaciones?</h2><p>Los logros obtenidos se conservarán.</p><div className="notifications-actions"><button type="button" disabled={busy} onClick={() => closeModal()}>No</button><button type="button" disabled={busy} onClick={() => remove(closeModal)}>Sí</button></div>{error && <p role="alert">{error}</p>}</>}
      </AnimatedDialog>}
    </>}
  </ProfileDrawer>
}
