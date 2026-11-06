// IDs persistidos: no renombrarlos al cambiar una imagen o su encuadre.
// Los ajustes recortan solamente el margen blanco exterior mediante CSS.
export const avatars = [
  { id: 'avatar_01', label: 'Avatar 01', marker: '01', image: new URL('../assets/images/avatars/avatar-01.png', import.meta.url).href, crop: { scale: 1.17, x: '.33%', y: '.28%' } },
  { id: 'avatar_02', label: 'Avatar 02', marker: '02', image: new URL('../assets/images/avatars/avatar-02.png', import.meta.url).href, crop: { scale: 1.2, x: '.48%', y: '-.1%' } },
  { id: 'avatar_03', label: 'Avatar 03', marker: '03', image: new URL('../assets/images/avatars/avatar-03.png', import.meta.url).href, crop: { scale: 1.165, x: '.05%', y: '-.19%' } },
  { id: 'avatar_04', label: 'Avatar 04', marker: '04', image: new URL('../assets/images/avatars/avatar-04.png', import.meta.url).href, crop: { scale: 1.14, x: '.18%', y: '0%' } },
  { id: 'avatar_05', label: 'Avatar 05', marker: '05', image: new URL('../assets/images/avatars/avatar-05.png', import.meta.url).href, crop: { scale: 1.115, x: '.27%', y: '-.05%' } },
  { id: 'avatar_06', label: 'Avatar 06', marker: '06', image: new URL('../assets/images/avatars/avatar-06.png', import.meta.url).href, crop: { scale: 1.18, x: '.33%', y: '.05%' } },
  { id: 'avatar_07', label: 'Avatar 07', marker: '07', image: new URL('../assets/images/avatars/avatar-07.png', import.meta.url).href, crop: { scale: 1.225, x: '.44%', y: '.05%' } },
  { id: 'avatar_08', label: 'Avatar 08', marker: '08', image: new URL('../assets/images/avatars/avatar-08.png', import.meta.url).href, crop: { scale: 1.2, x: '.81%', y: '-.29%' } },
  { id: 'avatar_09', label: 'Avatar 09', marker: '09', image: new URL('../assets/images/avatars/avatar-09.png', import.meta.url).href, crop: { scale: 1.125, x: '.14%', y: '0%' } },
]

export const getAvatar = id => avatars.find(avatar => avatar.id === id)
