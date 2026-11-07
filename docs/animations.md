# Interacciones y ventanas del onboarding

Se evaluó Motion for React: la versión instalada de React cumple sus requisitos
y su documentación contempla Vite. Para este alcance no se instaló: CSS y Web
Animations API permiten animar la geometría medida conservando los diálogos
nativos y sin añadir una dependencia.

Referencias: [Motion: instalación](https://motion.dev/docs/react-installation),
[Element.animate](https://developer.mozilla.org/en-US/docs/Web/API/Element/animate).

## Componentes y límites

- `AnimatedDialog.jsx` conserva dialog nativo, foco, Escape y fondo modal.
- `useSurfaceMotion.js` mide el botón real y la ventana en su posición final.
  Aplica la inversión geométrica mediante translate y escala uniforme; reproduce
  la transición hasta la geometría final y espera la salida antes de confirmar
  o desmontar. No anima width, height, top o left.
- `surfaceMotion.js` contiene las duraciones y escalas compartidas y las funciones
  de geometría. Sin un origen visible se usa el centro, sin inventar un botón.
- `AvatarPicker` quita los nombres visuales y mantiene radios con aria-label,
  IDs y nueve imágenes oficiales. Las capas separan expansión, flotación y escala
  de selección. IntersectionObserver pausa avatares fuera de vista.
- `SkipDialog` utiliza el mismo sistema sin flotación.
- `SinumoDatePicker` admite `animated`. Solo el calendario de abandono del
  onboarding lo activa como diálogo; el registro diario conserva su panel
  existente. Selección, formato local, fecha máxima y validación no cambian.

Las confirmaciones están protegidas por un bloqueo síncrono. Durante la entrada
no se enfoca un control animándose: el contenido está inert y se habilita/focaliza
al terminar. Durante la salida vuelve a estar inert; la acción se ejecuta una sola
vez al finalizar. El foco regresa al origen después de la restauración interna
de React, siempre que siga visible, conectado y habilitado. No se roba el foco
de otro diálogo abierto. Los temporizadores, animaciones y observers se limpian.

Un temporizador de respaldo evita ventanas bloqueadas si falla la animación.
Movimiento reducido omite las transformaciones y flotaciones, y confirma/cierra
inmediatamente. También se atiende el cambio de preferencia con la ventana abierta.
Los fades entre páginas y los reducers existentes se conservan.

## Finalización del cierre sin parpadeo

Se reprodujo en desarrollo y en un build servido con `npm run preview` una
restauración de opacidad de 0 a 1 al cancelar el efecto de salida antes de que
React desmontara el diálogo. No era una segunda instancia ni una reapertura:
ocho aperturas producían ocho montajes y ocho desmontajes, pero ocho fotogramas
opacos adicionales en el final del cierre. StrictMode duplicaba los efectos
iniciales en desarrollo; el mismo fallo aparecía sin ello en producción.

`useSurfaceMotion` conserva ahora el último fotograma de salida. Al finalizar,
cierra el dialog nativo y después ejecuta la única acción pendiente. Solo limpia
la animación tras cerrar el elemento, durante el desmontaje. La entrada sigue
limpiándose al llegar a su estado estable, que ya coincide con el estilo base.
No se añadieron retardos de ocultación ni se alteró el estado de perfil.

La prueba `tmp/verify-avatar-flicker.mjs` instrumenta únicamente el navegador
aislado de pruebas: observa montajes, showModal, fases, cancelaciones, fotogramas
y número de escrituras. No introduce logs en la aplicación. Para repetir contra
el build, ejecutar build y preview, y definir SINUMO_PREVIEW_URL con la URL local.
SINUMO_FLICKER_CONTEXT=onboarding permite probar la personalización inicial;
sin esa variable se prueba la misma galería desde Mi perfil.

## Ajustar intensidad

En `src/utils/surfaceMotion.js`:

- opening: 400 ms; closing: 300 ms.
- enterOvershoot: 1.035; exitOvershoot: 1.02.
- fallbackScale: .94 para ventanas sin origen visible.

En `src/styles/onboarding-motion.css`:

- --avatar-float-distance: -2.5px; --avatar-float-duration: 3.6s.
- --surface-float-distance: -1.5px; --surface-float-duration: 5s.
- --avatar-selection-scale: 1.06; --avatar-selection-duration: 340ms.
- La presión de botones usa scale(.97), 120 ms y recuperación de 200 ms.

`floating` habilita la flotación solo para el selector de avatares. El calendario
y las confirmaciones permanecen estables. No hay sonidos, animaciones de NUMO,
cambios clínicos ni escrituras nuevas de persistencia.
