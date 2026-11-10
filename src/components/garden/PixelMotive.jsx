import { memo } from 'react'
import { PixelFlower,PixelWateringCan } from './PixelGardenArt'
import { pixelPlantPosition } from './pixelGardenLayout'
import { GROWTH_LABELS } from '../../state/motivesGarden'

export default memo(function PixelMotive({plant,selected,created,thirsty,watering,growing,departing=false,onSelect,onWater,onBorn,onGrowthEnd,drag}){
  const {x,bottom}=pixelPlantPosition(plant.position)
  const fullText=plant.text,characters=Array.from(fullText),label=characters.length>58?characters.slice(0,55).join('')+'…':fullText
  return <div className={`pixel-motive ${selected?'pixel-motive-selected':''} ${departing?'pixel-motive-departing':''}`} data-motive-id={plant.id} style={{left:x,bottom:bottom-1,'--flower-height':`${[48,74,99,116,132][plant.stage]}px`}} aria-hidden={departing||undefined}>
    <div className="pixel-transfer">
      <div className="pixel-motive-caption">
        {thirsty&&!departing&&<button className="pixel-water-button" type="button" aria-label={`Regar: ${fullText}`} onClick={event=>{event.stopPropagation();onWater(plant.id)}}><PixelWateringCan/></button>}
        <button className="pixel-motive-bubble" type="button" disabled={departing} aria-label={`Ver motivo: ${fullText}`} onClick={event=>onSelect(plant.id,event.currentTarget)}><span>{label}</span></button>
      </div>
      <button type="button" className={`pixel-plant ${selected?'pixel-plant-selected':''}`} data-plant-id={plant.id} data-stage={plant.stage} disabled={departing} aria-pressed={selected} aria-controls={selected?'garden-motive-message':undefined} aria-label={`${fullText}. ${GROWTH_LABELS[plant.stage]}. ${thirsty?'Puedes regarla.':'Regada.'} Arrastra para reubicar; también puedes moverla desde su panel.`} onPointerDown={event=>drag.begin(event,plant)} onPointerMove={drag.move} onPointerUp={event=>drag.finish(event)} onPointerCancel={event=>drag.finish(event,true)} onLostPointerCapture={event=>{if(event.target===event.currentTarget)drag.finish(event,true)}} onClick={event=>{if(!drag.consumeClick(event))onSelect(plant.id,event.currentTarget)}}>
        <span className={`pixel-plant-birth ${created?'pixel-plant-new':''}`} onAnimationEnd={event=>{if(event.animationName==='pixel-birth')onBorn(plant.id)}}><span className={growing?'pixel-growth-pulse':''} onAnimationEnd={event=>{if(event.animationName==='pixel-growth')onGrowthEnd(plant.id)}}><span className="pixel-plant-sway"><PixelFlower stage={plant.stage} variant={plant.variant}/></span></span></span>
      </button>
      {watering&&<span className="pixel-water-show" aria-hidden="true"><PixelWateringCan/><i/><i/><i/></span>}
    </div>
  </div>
})
