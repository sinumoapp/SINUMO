# Módulos: mapa educativo y laboratorio

El acceso Módulos conserva la navegación existente. Precontemplación identifica una sección educativa; no clasifica al usuario ni modifica su etapa clínica.

## Archivos

- `src/data/modules.js`: catálogo con IDs estables, tres módulos, seis actividades genéricas y metadatos para etapas futuras. Conserva los IDs medical, psychological y respiratory.
- `src/components/home/ModulesPage.jsx`: mapa serpenteante, selección, contenedores provisionales, celebración con NUMO oficial y secuencia de avance.
- `src/state/moduleSimulation.js`: estado externo compartido entre mapa y laboratorio. Solo DEV puede leer o escribir la simulación.
- `src/components/development/ModuleLab.jsx`: laboratorio integrado en DevelopmentTools, cargado únicamente en DEV.
- `src/styles/modules.css`: profundidad con superficies sólidas, estados, trazados SVG, responsive, modo oscuro y movimiento reducido. Se retiraron los antiguos estilos de módulos de theme.css.
- `src/pages/Home.jsx`: el contenedor de módulos administra su contenido internamente para conservar el mapa y su scroll.

## Uso

Tocar un nodo disponible selecciona una única opción y reproduce una oscilación de 700 ms. Iniciar abre el contenedor correspondiente sin completar nada. Los nodos terminados permiten Revisar sin premiar nuevamente.

En desarrollo, Completar guarda la finalización simulada antes de mostrar el diálogo. Continuar regresa al mapa en su posición anterior. El nodo pulsa en dorado; a los 450 ms comienza el dibujo del siguiente tramo SVG durante 800 ms; a los 1250 ms desaparece el bloqueo del siguiente nodo. La secuencia termina a los 2100 ms. Nunca abre automáticamente el siguiente contenido. El último nodo muestra la celebración final sin buscar un sucesor.

Con prefers-reduced-motion se eliminan giros, pulsos y animaciones de trazos. El diálogo usa modalidad nativa, foco y salida por Escape/Continuar. Los estados tienen texto y símbolos además del color.

## Aislamiento

La clave localStorage `sinumo:dev:modules:v1` guarda IDs completados, nodo inspeccionado, posición y celebración pendiente. Se valida un prefijo secuencial del catálogo al restaurar. Una recarga durante la recompensa permite continuar desde ella. Pulsaciones repetidas no completan el mismo ID ni adelantan más de un nodo.

La simulación no llama a IndexedDB, useSinumoStore, logros, notificaciones, clasificación clínica ni billetera. Si localStorage está restringido, continúa en memoria. `demoRewardsFor` utiliza el adaptador central con modo `simulated`: muestra 50 NUMONEDAS por módulo y 15 por actividad, sin concederlas. La billetera real es independiente; véase `docs/numonedas-education.md`.

En producción se ignora la clave DEV; no aparecen Completar, laboratorio, recompensas de prueba ni herramientas de desarrollo. Los contenidos siguen siendo provisionales: la progresión educativa real requiere criterios profesionales futuros.

## Laboratorio

Modo desarrollo → LABORATORIO DE MÓDULOS → Abrir laboratorio de módulos permite activar la simulación, inspeccionar los nueve nodos, reiniciar/desbloquear el primero, avanzar secuencialmente, completar el seleccionado disponible y repetir celebración o camino. La simulación se comparte con la pantalla principal.

## Verificación

- `npm.cmd run lint` y `npm.cmd run build`.
- `node tmp/verify-module-path.mjs`: Chrome temporal, 320/360/390/1280 px, recorrido de nueve nodos, doble pulsación, revisión, recarga durante celebración, reinicio, animación y desbloqueo diferido, modo oscuro, movimiento reducido, ausencia de overflow horizontal y errores de consola. Compara todos los almacenes IndexedDB antes y después.
- `npm.cmd run preview -- --host 127.0.0.1 --port 4179`, seguido de `SINUMO_PREVIEW_URL=http://127.0.0.1:4179 node tmp/verify-module-path-production.mjs`: confirma ausencia de controles DEV e independencia de la clave de simulación en la compilación pública.

Las capturas y el resultado se guardan en tmp/modules-review. No se añadieron dependencias ni contenido clínico.

## Reproductor y catálogo actual

`medical`, `psychological` y `respiratory` tienen `type: 'video'` y usan el mismo `EducationalVideoPlayer`. Los seis IDs `precontemplation-activity-N` tienen `type: 'activity'` y conservan una pantalla provisional sin reproductor. Se mantienen los nueve nodos y su orden original.

Los metadatos incluyen versión, disponibilidad, revisión, URLs, subtítulos, transcripción, responsable y política de completado. Todos los contenidos siguen pendientes, sin videos ni criterios clínicos inventados. En producción ningún contenido vacío puede acreditarse. En DEV, «Simular finalización» permite comprobar el recorrido existente. No abre el siguiente nodo automáticamente y conserva el scroll.

La verificación actual está en `tests/verify-numoneda-education.mjs` y sus escenarios: recorrido de nueve nodos, aislamiento de datos, billetera, reproductor técnico y compilación de producción.

## Corrección de Iniciar y controles superiores

El botón Iniciar desbordaba las filas de 180 px: un nodo principal completo, incluyendo sus etiquetas y acción, ocupa más de 220 px. El siguiente `li` interceptaba el clic en su centro. `elementFromPoint` devolvía ese `li`, y un clic nativo no abría nada, aunque llamar a `.click()` desde JavaScript sí funcionaba.

`moduleMapLayout` comparte filas de 240 px, centros y dimensiones entre CSS y el trazado SVG. Así toda el área táctil cabe dentro de su propia fila. Iniciar valida y recibe el ID explícito, cierra la selección y abre el componente correcto. Se conserva el ID y se devuelve el foco al nodo al regresar.

El control único **✓ Completar** está arriba a la derecha en las tres pantallas de video y las seis actividades, solo en DEV. Respeta el estado de simulación del laboratorio, mantiene sus guardas de unicidad y reutiliza el mismo diálogo de recompensa. Continuar restaura la posición guardada, muestra el nodo dorado y reproduce el camino/desbloqueo; no abre el siguiente contenido.

`tests/verify-numo-dressing.mjs` añade hit-tests y eventos nativos de mouse y tacto para los nueve botones Iniciar y Completar, además de confirmar el aislamiento de IndexedDB y el reinicio en el laboratorio existente.
