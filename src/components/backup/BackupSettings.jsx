import { useMemo, useRef, useState } from 'react'
import { Download, Upload, X } from 'lucide-react'
import AnimatedDialog from '../AnimatedDialog'
import { backupSummary, BACKUP_LIMITS } from '../../state/backupSchema'
import { encryptBackup, decryptBackup, passwordError, parseBackupContainer } from '../../services/backupCrypto'
import { captureBackup, restoreBackup } from '../../services/backupStorage'
import { chooseBackupDestination, deliverBackup } from '../../services/backupDownload'
import { withExclusiveData } from '../../services/dataSession'
import '../../styles/backup.css'

function BackupDialog({ mode, openerRef, onDismiss, runBackup }) {
  const [password,setPassword]=useState(''),[confirmation,setConfirmation]=useState(''),[show,setShow]=useState(false)
  const [file,setFile]=useState(null),[payload,setPayload]=useState(null),[confirmed,setConfirmed]=useState(false)
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[fatal,setFatal]=useState(false)
  const lock=useRef(false)
  const creating=mode==='create',summary=useMemo(()=>payload?backupSummary(payload):null,[payload])
  const execute=async event=>{
    event.preventDefault()
    if(lock.current)return
    if(creating){const issue=passwordError(password);if(issue){setError(issue);return}if(password!==confirmation){setError('Las contraseñas no coinciden.');return}}
    if(!creating&&!payload&&!file){setError('Selecciona un archivo .sinumo.');return}
    if(payload&&!confirmed)return
    lock.current=true;setBusy(true);setError('');setMessage('')
    let stayLocked=false
    try {
      if(creating){
        const destination=await chooseBackupDestination()
        if(destination===false)return
        const text=await runBackup(async()=>{
          const create=async()=>encryptBackup((await captureBackup()).payload,password)
          return navigator.locks ? withExclusiveData(create) : create()
        })
        setPassword('');setConfirmation('')
        setMessage(await deliverBackup(text,destination))
      } else if(!payload){
        if(!/\.sinumo$/i.test(file.name))throw new Error('Selecciona un archivo con extensión .sinumo.')
        if(file.size>BACKUP_LIMITS.file)throw new Error('El archivo supera el límite de 16 MB.')
        const text=await file.text();parseBackupContainer(text)
        setPayload(await decryptBackup(text,password));setPassword('')
      } else {
        await runBackup(()=>restoreBackup(payload),{reloading:true})
        stayLocked=true;setMessage('Datos restaurados. Recargando SINUMO…')
        window.location.reload()
      }
    } catch(failure){
      setError(failure.message || 'No se pudo completar la operación. No continúes hasta revisar el almacenamiento.')
      if(failure.recoveryRequired){stayLocked=true;setFatal(true)}
      setPassword('');setConfirmation('')
    } finally {if(!stayLocked){lock.current=false;setBusy(false)}}
  }
  return <AnimatedDialog className="backup-dialog" labelledBy="backup-title" openerRef={openerRef} onDismiss={onDismiss} initialFocus="input" canDismiss={()=>!lock.current}>
    {({close})=><div className="backup-dialog-body" onKeyDown={event=>{
      if(event.key!=='Tab')return
      const focusable=[...event.currentTarget.querySelectorAll('button:not(:disabled),input:not(:disabled)')],first=focusable[0],last=focusable.at(-1)
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
    }}>
      <button type="button" className="backup-close" aria-label="Cerrar respaldo y recuperación" disabled={busy} onClick={()=>close()}><X size={20}/></button>
      <h2 id="backup-title">{creating?'Crear respaldo':'Restaurar respaldo'}</h2>
      <p>{creating?'Guarda una copia protegida de tus datos para poder recuperarlos en este u otro dispositivo.':'Selecciona tu archivo protegido y desbloquéalo para revisar su contenido antes de reemplazar datos.'}</p>
      <form onSubmit={execute} aria-busy={busy}>
        {!creating&&!payload&&<label>Archivo protegido (.sinumo)<input type="file" accept=".sinumo,application/octet-stream" disabled={busy} onChange={event=>{setFile(event.target.files?.[0]??null);setError('');setPassword('')}}/></label>}
        {!payload&&!message&&<>
          <label>Contraseña de respaldo<input name="backupPassword" type={show?'text':'password'} autoComplete={creating?'new-password':'off'} minLength={creating?12:1} maxLength={128} value={password} required disabled={busy} onChange={event=>setPassword(event.target.value)}/></label>
          {creating&&<label>Confirmación de contraseña<input name="backupConfirmation" type={show?'text':'password'} autoComplete="new-password" maxLength={128} value={confirmation} required disabled={busy} onChange={event=>setConfirmation(event.target.value)}/></label>}
          <button type="button" className="backup-show" aria-pressed={show} disabled={busy} onClick={()=>setShow(value=>!value)}>{show?'Ocultar contraseña':'Mostrar contraseña'}</button>
          {creating&&<><p className="backup-help">Usa al menos 12 caracteres; puedes elegir una frase de varias palabras.</p><p>Necesitarás esta contraseña para recuperar el respaldo. SINUMO no puede recuperarla por ti.</p></>}
        </>}
        {summary&&<section className="backup-preview" aria-labelledby="backup-preview-title">
          <h3 id="backup-preview-title">Resumen del respaldo</h3>
          <dl><dt>Creado</dt><dd>{new Date(summary.createdAt).toLocaleString('es-CL')}</dd><dt>Formato</dt><dd>{summary.formatVersion}</dd><dt>Registros de consumo</dt><dd>{summary.records}</dd><dt>Motivos del jardín</dt><dd>{summary.motives}</dd><dt>Contenidos completados</dt><dd>{summary.education}</dd><dt>Perfil</dt><dd>{summary.profile?'Incluido':'Sin perfil'}</dd><dt>Artículos en inventario</dt><dd>{summary.inventory}</dd></dl>
          <h3>Reemplazar mis datos actuales</h3><p>Esta acción reemplazará tus datos actuales por los del respaldo seleccionado.</p>
          <p>Cierra las otras pestañas de SINUMO. Al terminar, la aplicación se recargará para mostrar todos los datos recuperados juntos.</p>
          <label className="backup-confirm"><input name="backupReplaceConfirmed" type="checkbox" checked={confirmed} disabled={busy} onChange={event=>setConfirmed(event.target.checked)}/>Entiendo y quiero reemplazar mis datos actuales.</label>
        </section>}
        {error&&<p role="alert" className="backup-error">{error}</p>}
        {message&&<p role="status">{message}</p>}
        {busy&&!fatal&&<p role="status">{payload?'Restaurando datos. Mantén SINUMO abierto…':'Preparando el archivo protegido…'}</p>}
        {fatal?<button type="button" className="button button--primary" onClick={()=>window.location.reload()}>Recargar para recuperar</button>:message&&!busy?<button type="button" className="button button--primary" onClick={()=>close()}>Cerrar</button>:<button type="submit" className="button button--primary" disabled={busy||Boolean(payload&&!confirmed)}>{creating?'Crear y descargar respaldo':payload?'Reemplazar datos':'Desbloquear respaldo'}</button>}
      </form>
    </div>}
  </AnimatedDialog>
}
export default function BackupSettings({ runBackup }) {
  const [mode,setMode]=useState(null),opener=useRef(null)
  return <section className="home-card settings-backup" aria-labelledby="settings-backup-title">
    <h2 id="settings-backup-title">Respaldo y recuperación</h2>
    <p>Tu respaldo es manual: crea y conserva el archivo protegido. SINUMO no guarda copias automáticas ni lo envía a la nube.</p>
    <div className="backup-actions">{[['create','Crear respaldo',Download],['restore','Restaurar respaldo',Upload]].map(([key,label,Icon])=><button type="button" key={key} disabled={!runBackup} onClick={event=>{opener.current=event.currentTarget;setMode(key)}}><Icon size={19} aria-hidden="true"/>{label}</button>)}</div>
    {mode&&<BackupDialog key={mode} mode={mode} openerRef={opener} onDismiss={()=>setMode(null)} runBackup={runBackup}/>}
  </section>
}
