import { useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import EmotionField from '../home/EmotionField'
import { dailyRecordsByDate, recordErrors } from '../../state/tracking'
import { formatDateOnly } from '../../utils/dateOnly'
import EasyInstruction from './EasyInstruction'
import { easyInstructions } from '../../data/easyInstructions'

export default function EasyRecord({ data, today, onSave, onSavingChange }) {
  const [date]=useState(today)
  const existing=dailyRecordsByDate(data.records).get(date)
  const [total,setTotal]=useState(existing ? String(existing.total) : '0'),[emotion,setEmotion]=useState(existing?.emotionId??null)
  const [replace,setReplace]=useState(false),[saving,setSaving]=useState(false),[saved,setSaved]=useState(false),[error,setError]=useState('')
  const lock=useRef(false)
  const values={date,total,time:existing?.time??'',emotionId:emotion}
  const dayLabel=date===today?'hoy':formatDateOnly(date)
  const errors=recordErrors(values,data.metadata?.trackingStartedOn,today),valid=Object.keys(errors).length===0
  const change=value=>{setTotal(value);setReplace(false);setError('')}
  const submit=async event=>{
    event.preventDefault()
    if(lock.current||!valid||existing&&!replace)return
    lock.current=true;setSaving(true);onSavingChange(true);setError('')
    try{
      // The shared service writes a confirmed replacement daily total and its
      // deduplicated rewards. Easy uses its persistent message for presentation.
      await onSave(values,true,{deferCelebrations:true})
      setSaved(true)
    }catch(failure){lock.current=false;setError(failure.message||'No se pudo guardar. Inténtalo de nuevo.')}
    finally{setSaving(false);onSavingChange(false)}
  }
  if(saved)return <section className="easy-panel easy-saved" role="status"><h2 tabIndex={-1}>¡Registro guardado!</h2><p>Tu total del {formatDateOnly(date)}: <strong>{Number(total)} cigarrillos</strong>.</p><p>Puedes consultarlo también en SINUMO normal.</p></section>
  return <section className="easy-panel">
    <h2 tabIndex={-1}>¿Cuántos cigarrillos quieres registrar?</h2>
    <p>{date===today?'Hoy, ':''}{formatDateOnly(date)}</p><EasyInstruction instruction={easyInstructions.record}/>
    <form onSubmit={submit} aria-busy={saving}>
      <fieldset disabled={saving} className="easy-record-fields"><legend className="home-sr-only">Total diario de hoy</legend>
        <div className="easy-counter">
          <label>Total del día<input id="easy-total" type="number" inputMode="numeric" min="0" step="1" required value={total} onChange={event=>change(event.target.value)} aria-describedby="easy-record-help"/></label>
          <button type="button" aria-label="Restar un cigarrillo" disabled={Number(total)<=0||!/^\d+$/.test(total)} onClick={()=>change(String(Math.max(0,Number(total)-1)))}><Minus aria-hidden="true"/><span>Menos</span></button>
          <button type="button" aria-label="Añadir un cigarrillo" disabled={!/^\d+$/.test(total)||!Number.isSafeInteger(Number(total)+1)} onClick={()=>change(String(Number(total)+1))}><Plus aria-hidden="true"/><span>Más</span></button>
        </div>
        <p id="easy-record-help">Es el total completo del día, no una cantidad para sumar.</p>
        {total!==''&&errors.total&&<p role="alert">{errors.total}</p>}
        <details className="easy-emotion"><summary>Emoción (opcional)</summary><EmotionField value={emotion} onChange={value=>{setEmotion(value);setReplace(false)}} disabled={saving}/></details>
        {existing&&<label className="easy-checkbox"><input id="easy-replace" type="checkbox" checked={replace} onChange={event=>setReplace(event.target.checked)}/>Confirmo reemplazar el registro guardado de {dayLabel} ({existing.total} cigarrillos) por este total.</label>}
      </fieldset>
      {error&&<p role="alert">{error}</p>}
      {!data.metadata?.trackingStartedOn&&<p role="status">Espera a que termine el guardado inicial para registrar tu día.</p>}
      <button type="submit" className="easy-primary" disabled={!valid||saving||Boolean(existing&&!replace)}>{saving?'Guardando…':'Confirmar y guardar mi día'}</button>
    </form>
  </section>
}
