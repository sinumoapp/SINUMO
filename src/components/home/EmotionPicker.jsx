import { useRef, useState } from 'react'
import AnimatedDialog from '../AnimatedDialog'
import HomeIcon from './HomeIcon'
import { emotions, getEmotion } from '../../data/emotions'
import useEmotionWave from '../../hooks/useEmotionWave'

export default function EmotionPicker({ value, openerRef, onDismiss, onConfirm }) {
  const [draft,setDraft] = useState(value || null), [confirming,setConfirming]=useState(false)
  const background=useRef(null),ripple=useRef(null),confirmation=useRef(false)
  const wave=useEmotionWave(background,ripple)
  const [initialColor]=useState(()=>getEmotion(value)?.color || 'var(--emotion-panel, #F8F6FD)')
  return <AnimatedDialog className="emotion-dialog" labelledBy="emotion-picker-title" describedBy="emotion-picker-help" openerRef={openerRef} initialFocus=".emotion-option[aria-pressed='true'], .emotion-option" onDismiss={onDismiss}>
    {({close})=><div className="emotion-surface">
      <div ref={background} className="emotion-background" style={{backgroundColor:initialColor}} aria-hidden="true"><div ref={ripple} className="emotion-ripple" /></div>
      <div className="emotion-content">
        <header><h2 id="emotion-picker-title">¿CÓMO TE SENTÍAS?</h2><button type="button" className="emotion-close" aria-label="Cerrar selector de emociones sin guardar" onClick={()=>close()}>×</button></header>
        <p id="emotion-picker-help">Puedes seleccionar una emoción o continuar sin elegir ninguna.</p>
        <p className="emotion-scope">Emoción general del día. Se añadirá al registro cuando guardes el total diario.</p>
        <div className="emotion-grid" role="group" aria-label="Emociones disponibles">{emotions.map(emotion=><button key={emotion.id} type="button" className="emotion-option" aria-pressed={draft===emotion.id} style={{'--emotion-accent':emotion.color}} onClick={event=>{setDraft(emotion.id);wave(emotion.color,event.currentTarget)}}><HomeIcon name={emotion.icon}/><span>{emotion.label}</span><span className="emotion-check" aria-hidden="true">{draft===emotion.id?'✓':''}</span></button>)}</div>
        <button className="button button--primary emotion-confirm" type="button" disabled={!draft} onClick={()=>{if(confirmation.current)return;confirmation.current=true;setConfirming(true);close(()=>onConfirm(draft))}}>{confirming?'✓ Emoción elegida':'GUARDAR EMOCIÓN'}</button>
        <button className="button button--easy" type="button" onClick={()=>close(()=>onConfirm(null))}>Continuar sin emoción</button>
        <button className="emotion-cancel" type="button" onClick={()=>close()}>Cancelar</button>
      </div>
    </div>}
  </AnimatedDialog>
}
