# Navegación de SINUMO 0.5

El avatar derecho abre `ProfileDrawer`, un diálogo nativo modal. El navegador
mantiene el foco dentro del panel y vuelve inerte el fondo. El componente bloquea
el scroll, anima la entrada y salida durante 280 ms y restaura el foco al avatar
al cerrar. Admite Escape, botón de cierre y clic en el fondo atenuado.

Mi perfil reutiliza `PersonalizationPage` y `AvatarPicker`. Cada modificación
utiliza la acción `profile` y el guardado IndexedDB existente; no reinicia el
onboarding. Los avisos de guardado y error siguen visibles. Los objetivos del
panel y de la barra utilizan la misma sección `goals`. NUMO queda bloqueado;
el identificador provisional N admite un recurso oficial futuro sin inventar
otra mascota. Los avatares reutilizan los nueve PNG oficiales del catálogo,
conservando los identificadores de los perfiles anteriores.

## Actividades públicas

Editar `src/data/activities.json`. Mantener `version: 1` y añadir objetos en
`activities` con `id` único, `title`, `date` (YYYY-MM-DD), `startTime` y `endTime`
(HH:mm, opcionales), `location`, `description` y `type` (opcionales).

El archivo inicial está vacío: no publica actividades ficticias. Solo incorporar
actividades reales autorizadas por el equipo, sin datos de participantes.
`services/activities.js` valida fechas/horas, descarta entradas inválidas o
duplicadas y ordena por fecha/hora. Las actividades nocturnas de varios días
necesitarán ampliar el esquema; por ahora la hora final pertenece al mismo día.
`getActivities` es el punto para conectar un futuro servicio administrado.
No hay edición pública, Google Calendar ni cambios en IndexedDB.

## Barra y SOS

`useRetractableNavigation` escucha scroll pasivamente y procesa como máximo una
vez por frame mediante requestAnimationFrame. Acumula 28 px en la misma dirección;
bajar retrae y subir expande. Cerca del inicio, al enfocar la barra o pulsar su
parte visible, vuelve a expandirse. No hay pestaña ni botón adicional. Solo funciona en Home; formularios, paneles,
diálogos, navegación y SOS mantienen la barra expandida. La detección adicional
de teclado usa foco editable y visualViewport cuando está disponible. No pretende
detectar teclados de todos los dispositivos.

Los botones secundarios retraídos quedan inertes y ocultos a tecnologías de
asistencia, pero sus círculos permanecen visibles con opacidad reducida. La propia
barra admite foco y Enter/Espacio para expandirse. El toque sobre un icono parcial
expande sin activar su destino. SOS conserva su acceso especial.

`useNavigationGeometry` mide altura, borde, distancia inferior (incluida safe area),
posición y tamaño de los círculos. ResizeObserver recalcula al cambiar dimensiones;
usa medidas sin transformaciones para no acumular desplazamientos. Toda la barra
se mueve con `transform`, y un ajuste geométrico del SOS permite mantener visible
su mitad sin alterar el diseño expandido ni recortar dentro de la barra.

En `home-navigation.css`, `--nav-icon-visible-ratio: .25` determina cuánto se ve
de los círculos secundarios, y `--nav-sos-visible-ratio: .5` cuánto se ve de SOS.
`--nav-slide-distance` calcula el desplazamiento completo, y `--nav-sos-adjust`
el ajuste relativo de SOS. Las opacidades son `--nav-collapsed-icon-opacity: .42`
y `--nav-collapsed-sos-opacity: .58`. `--nav-duration: 300ms` controla la transición
ease-in-out. Los textos secundarios quedan transparentes y fuera del viewport;
ningún botón se desmonta ni se oculta con display/visibility.

Los listeners, observers, frames y temporizadores se limpian al desmontar.

`useSosTransition` bloquea pulsaciones repetidas con una referencia síncrona.
`SOS_DURATION` controla la duración total (500 ms) antes de abrir el SOS existente,
sin añadir otra transición de navegación. Un temporizador independiente de CSS
garantiza la navegación aunque la animación no se ejecute. `SosTransition` dibuja
una capa radial y seis partículas, sin bloquear los punteros. Movimiento reducido
omite el efecto y navega inmediatamente.

En `styles/home-navigation.css`, ajustar `--sos-radial-color` y
`--sos-particle-color`; los colores del círculo están en `.home-sos-circle`.
`SOS_DURATION` sincroniza la capa, las partículas, el botón y la navegación.
La barra usa `--nav-duration` (300 ms); `DRAWER_DURATION` en `ProfileDrawer.jsx`
sincroniza las animaciones del panel y su temporizador de cierre (280 ms).

Pendientes: logros reales, personalización de NUMO, actividades oficiales,
configuración avanzada y un servicio administrado de eventos. No se añadieron
puntos, medallas, tienda, notificaciones ni nuevas dependencias.
