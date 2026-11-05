import { officialImages } from '../assets/officialImages'
export default function Numo({ animation = 'idle', breathing = true }) {
  // Todas las variantes usan la imagen estática por ahora.
  // Para WebP: elegir el recurso según animation. Para Rive: sustituir solo
  // el contenido de este contenedor y conectar animation con sus estados.
  // breathing={false} desactiva la microanimación al incorporar el recurso real.
  return <div className="numo-frame" data-animation={animation}>
    <div className={`numo-artwork${breathing && animation === 'idle' ? ' numo-artwork--breathing' : ''}`}>
      <img className="numo-image" src={officialImages.numo} alt="NUMO sonriente, mascota con forma de alvéolo pulmonar" />
    </div>
  </div>
}
