import { useRef, useState } from 'react'
import { getEmotion } from '../../data/emotions'
import HomeIcon from './HomeIcon'
import EmotionPicker from './EmotionPicker'

export default function EmotionField({ value, onChange, disabled }) {
  const [open,setOpen]=useState(false)
  const opener=useRef(null),emotion=getEmotion(value)
  return <section className="emotion-field" aria-labelledby="daily-emotion-label">
    <h2 id="daily-emotion-label">¿CÓMO TE SENTÍAS?</h2><p>Puedes seleccionar una emoción o continuar sin elegir ninguna.</p>
    <button ref={opener} type="button" className="emotion-field-trigger" aria-haspopup="dialog" aria-expanded={open} disabled={disabled} onClick={()=>setOpen(true)} style={{'--emotion-accent':emotion?.color || '#EEE5FB'}}><HomeIcon name={emotion?.icon || 'circle-ellipsis'}/><span>{emotion?.label || 'Elegir emoción (opcional)'}</span><span aria-hidden="true">›</span></button>
    <small>Se guarda junto al total diario. No representa un episodio individual.</small>
    {open&&<EmotionPicker value={value} openerRef={opener} onDismiss={()=>setOpen(false)} onConfirm={id=>{onChange(id);setOpen(false)}}/>}
  </section>
}
