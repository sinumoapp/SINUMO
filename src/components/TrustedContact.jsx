import { useId, useRef, useState } from 'react'
import { Phone } from 'lucide-react'
import { contactTel, normalizeTrustedContact } from '../utils/trustedContact'
import '../styles/trusted-contact.css'

export function ContactCall({ contact }) {
  const href = contactTel(contact)
  if (!href) return null
  return <div className="contact-call"><strong>{contact.name}</strong><span>{contact.phone}</span><a className="contact-primary" href={href}><Phone size={21} aria-hidden="true"/>Llamar</a><p>Se abrirá la aplicación de llamadas de tu dispositivo. Si no tienes una compatible, puedes marcar este número desde otro teléfono.</p></div>
}

export default function TrustedContact({ contact, onSave, onboarding = false, onContinue }) {
  const [editing, setEditing] = useState(onboarding || !contact)
  const [name, setName] = useState(contact?.name ?? '')
  const [phone, setPhone] = useState(contact?.phone ?? '')
  const [confirm, setConfirm] = useState(false), [error, setError] = useState(''), [status, setStatus] = useState(''), [busy, setBusy] = useState(false)
  const phoneHelp = useId()
  const lock = useRef(false)
  const save = async value => {
    if (lock.current) return
    lock.current = true; setBusy(true); setError('')
    try { await onSave(value); setEditing(false); setConfirm(false); setStatus(value ? 'Contacto guardado en este dispositivo.' : 'Contacto eliminado.'); if (onboarding) onContinue() }
    catch { setError('No pudimos guardar el contacto. Inténtalo de nuevo.'); }
    finally { lock.current = false; setBusy(false) }
  }
  return <section className="trusted-contact" aria-label="Contacto de confianza">
    {onboarding ? <h1 tabIndex={-1}>¿Hay alguien con quien puedas contar?</h1> : <h2>Contacto de confianza</h2>}
    <p>Si alguna vez tienes muchas ganas de fumar, SINUMO puede ayudarte a llamar a una persona de confianza.</p>
    {editing ? <form noValidate onSubmit={event => { event.preventDefault(); const value = normalizeTrustedContact({ name, phone }); if (!value) { setError('Ingresa un nombre y un teléfono válido de 7 a 15 dígitos. Puedes incluir + y el código de país.'); return }; save(value) }}>
      <label>Nombre del contacto<input name="contactName" autoComplete="section-trusted name" maxLength={80} value={name} disabled={busy} required onChange={event => { setName(event.target.value); setError('') }} /></label>
      <label>Número telefónico<input name="contactPhone" type="tel" inputMode="tel" autoComplete="section-trusted tel" maxLength={60} value={phone} disabled={busy} required aria-describedby={phoneHelp} onChange={event => { setPhone(event.target.value); setError('') }} /></label>
      <p id={phoneHelp}>Puedes usar un número chileno o de otro país. Para llamadas internacionales, incluye + y el código de país. Se guarda solo en este dispositivo.</p>
      <button className="contact-primary" disabled={busy} type="submit">{busy ? 'Guardando…' : onboarding ? 'Guardar y continuar' : 'Guardar contacto'}</button>
      {!onboarding && contact && <button type="button" disabled={busy} onClick={() => { setEditing(false); setError('') }}>Cancelar</button>}
    </form> : contact ? <><ContactCall contact={contact}/><button type="button" onClick={() => { setName(contact.name); setPhone(contact.phone); setEditing(true); setStatus('') }}>Editar o reemplazar contacto</button><button type="button" onClick={() => setConfirm(true)}>Eliminar contacto</button></> : <button type="button" onClick={() => { setName(''); setPhone(''); setEditing(true) }}>Agregar contacto</button>}
    {confirm && <div className="contact-confirm" role="group" aria-label="Confirmar eliminación"><p>¿Eliminar este contacto de confianza?</p><button type="button" disabled={busy} onClick={() => save(null)}>Sí, eliminar contacto</button><button type="button" disabled={busy} onClick={() => setConfirm(false)}>Cancelar</button></div>}
    {error && <p role="alert">{error}</p>}<p role="status">{status}</p>
    {onboarding && <button type="button" disabled={busy} onClick={onContinue}>Ahora no</button>}
  </section>
}
