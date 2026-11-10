# Tu jardín de motivos — mundo 2D personal

La sección Mis objetivos conserva la experiencia inmersiva y el escenario lateral pixel art. No se incorporan dependencias ni se modifica IndexedDB, consumo, perfil, logros o módulos.

## Cinco etapas y migración

`src/state/motivesGarden.js` usa esquema 2 y conserva la clave `sinumo.motives-garden.v1`. Se aceptan documentos de esquema 1 y 2; cualquier otro formato se conserva y se muestra un error, sin sobrescribirlo.

Las cuatro etapas antiguas se convierten a `[1, 2, 3, 4]`: los brotes y flores existentes mantienen un nivel equivalente y ninguna flor plena retrocede. Los IDs, texto, posición, fecha de creación, último riego y campos adicionales se conservan. La conversión se hace en memoria al leer y se escribe únicamente al guardar una acción real. Volver a normalizar un esquema 2 no vuelve a sumar etapas.

Las plantas nuevas empiezan en 0 (Semilla), seguidas de Brote joven, Planta en desarrollo, Flor joven y Flor plena. Los cinco sprites son distintos. El esquema guarda firstWaterPending para la primera atención y needsWater como fotografía de estado al guardar. La disponibilidad visible siempre se recalcula con las fechas, para que un booleano antiguo no bloquee un riego.

## Riego

Una semilla nueva tiene lastWateredAt: null y puede regarse inmediatamente. Los brotes antiguos de etapa 0 que aún no habían recibido un riego conservan su fecha histórica y quedan pendientes de su primera atención. El primer riego avanza una etapa; los siguientes se permiten cada 24 horas, sin cuentas regresivas visibles.

Una regadera aparece encima de cada burbuja solo cuando corresponde. También existe Regar en el panel de la flor cuando está disponible. Guardar el riego retira el icono, muestra una regadera con tres gotas y reproduce un estiramiento si se avanzó de etapa. Las flores plenas pueden seguir regándose al cumplirse el intervalo, sin superar el máximo. Pulsaciones repetidas no producen crecimiento duplicado.

No existe deterioro, pérdida de etapas ni relación entre riego y consumo. Se revisa el tiempo cada minuto, al volver a la pestaña y cuando otra pestaña cambia los datos.

## Burbujas y composición

Cada motivo tiene una burbuja permanente, con una cola anclada al sprite. Muestra hasta tres líneas y resume textos de más de 58 caracteres con puntos suspensivos. El nombre accesible y el panel conservan siempre el texto completo, de hasta 240 caracteres. El alto de la burbuja cambia con el tamaño visual de la planta.

Hay tres posiciones seguras por tramo de 960 px, con más espacio entre flores, texto y vegetación decorativa. Se conserva el entero position como identidad del lugar; no se guardan coordenadas que dependan del tamaño de pantalla. La tierra visible se reduce en 72 px y algunos árboles secundarios alternan entre tramos, para dejar más protagonismo a los motivos.

## Arrastrar y replantar

`useFlowerDrag.js` diferencia un toque de un arrastre a partir de ocho píxeles. Tocar selecciona; arrastrar el sprite captura el puntero y evita que ese gesto desplace el fondo. El fondo sigue ofreciendo desplazamiento táctil nativo, ratón, rueda y teclado.

Al arrastrar se levanta la planta; su representación sigue el dedo o ratón mediante variables CSS. Un marcador muestra el espacio libre más cercano. Se hace scroll automático si el puntero se acerca a un borde. Al soltar se ajusta a ese espacio, reproduce la animación de replantado y guarda position. Si no hay un espacio libre cercano, se cancela, vuelve al lugar anterior y se anuncia el resultado. Cancelar el gesto o fallar el guardado tampoco cambia la posición persistida.

Las zonas permitidas están separadas de árboles, piedras y decoraciones. El modelo también rechaza posiciones fuera del mundo disponible o ya ocupadas. Los controles de reubicación del panel permiten mover al siguiente espacio libre por teclado. La replantación no utiliza ni reproduce el nacimiento.

## Eliminar

Eliminar abre una confirmación accesible con Cancelar y Eliminar. Cancelar no cambia datos. Confirmar guarda la eliminación del motivo y luego deja una copia visual no interactiva que se retira suavemente durante 600 ms. No se espera una animación para confirmar el guardado: recargar después de confirmar no recupera una flor eliminada. Si el almacenamiento falla, se conserva la planta y el diálogo muestra el error.

## Rendimiento y accesibilidad

El paisaje sigue usando SVG originales con coordenadas enteras y bordes nítidos, sin motores ni 3D. Las microanimaciones de nubes, copas e islitas se pausan fuera de vista, con la pestaña oculta y durante los diálogos. La actualización del arrastre usa referencias y requestAnimationFrame solo mientras se mueve una flor; no hay estado React por frame.

Las flores y sus burbujas son controles HTML reales, con texto y estado accesibles. La selección, creación, crecimiento, riego, traslado y eliminación tienen capas de animación separadas. prefers-reduced-motion desactiva las animaciones ambientales y decorativas; las acciones siguen funcionando. La interfaz no muestra temporizadores ni cuentas regresivas de riego.

## Archivos

- `src/state/motivesGarden.js`: esquema 2, migración, cinco etapas, riego, reubicación y eliminación.
- `src/services/motivesGarden.js`: guardado normalizado en la clave existente.
- `src/components/garden/MotivesGarden.jsx`: acciones, confirmación y coordinación.
- `src/components/garden/PixelMotive.jsx`: burbuja, sprite, regadera y efectos por motivo.
- `src/components/garden/PixelGardenArt.jsx`: cinco etapas y regadera pixel art.
- `src/components/garden/pixelGardenLayout.js`: zonas permitidas y ajuste a lugares libres.
- `src/hooks/useFlowerDrag.js`: gestos, destino y autoscroll.
- `src/hooks/useGardenScroll.js`: separación del arrastre de fondo y de flores.
- `src/styles/motives-garden.css`: layout, burbujas y microanimaciones.

## Verificación

- `node tests/motives-garden.test.mjs`: migración idempotente, preservación, primer riego inmediato, límite exacto de 24 horas, cinco etapas, riegos repetidos, movimiento válido/ocupado/fuera de rango y eliminación.
- `node tests/pixel-garden.test.mjs`: zonas estables, anclaje al terreno y rechazo de objetivos no plantables.
- `node tmp/verify-pixel-garden.mjs`: Chrome temporal, 320/360/390/1280 px, motivos antiguos, burbujas/textos largos, regadera y crecimiento por cinco etapas, ratón y tacto, rechazo de lugares ocupados, controles por teclado, cancelación/confirmación de eliminación, scroll del fondo, oscuro, movimiento reducido y persistencia al volver. Comprueba consola e igualdad de IndexedDB.
- `npm.cmd run lint` y `npm.cmd run build`.

Capturas en `tmp/pixel-garden-review`. Los registros y fechas ficticias se usan exclusivamente en el perfil temporal de pruebas. Las comprobaciones móviles son emuladas, no mediciones de FPS en dispositivos físicos.
