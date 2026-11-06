export default function StorageNotice({ storage }) {
  if (!storage) return null
  return <div className={`storage-notice${storage.saveStatus === 'error' ? ' storage-notice--error' : ''}`} role="status">
    {storage.saveStatus === 'error' ? <><span>No se guardaron los últimos cambios. {storage.saveError}</span><button type="button" onClick={storage.retrySave}>Reintentar guardado</button></>
      : storage.saveStatus === 'saving' ? 'Guardando en este dispositivo…' : storage.saveStatus === 'saved' ? 'Guardado en este dispositivo' : ''}
  </div>
}
