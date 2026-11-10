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

No hay llamadas a IndexedDB, useSinumoStore, logros, notificaciones, clasificación clínica ni saldo. Si localStorage está restringido, la prueba continúa en memoria. Las recompensas separan displayed, granted (vacío) y pendingDefinition. El ejemplo numocoins usa previewOnly: true. No existe billetera ni inventario.

En producción se ignora la clave DEV; no aparecen Completar, laboratorio, recompensas de prueba ni herramientas de desarrollo. Los contenidos siguen siendo provisionales: la progresión educativa real requiere criterios profesionales futuros.

## Laboratorio

Modo desarrollo → LABORATORIO DE MÓDULOS → Abrir laboratorio de módulos permite activar la simulación, inspeccionar los nueve nodos, reiniciar/desbloquear el primero, avanzar secuencialmente, completar el seleccionado disponible y repetir celebración o camino. La simulación se comparte con la pantalla principal.

## Verificación

- `npm.cmd run lint` y `npm.cmd run build`.
- `node tmp/verify-module-path.mjs`: Chrome temporal, 320/360/390/1280 px, recorrido de nueve nodos, doble pulsación, revisión, recarga durante celebración, reinicio, animación y desbloqueo diferido, modo oscuro, movimiento reducido, ausencia de overflow horizontal y errores de consola. Compara todos los almacenes IndexedDB antes y después.
- `npm.cmd run preview -- --host 127.0.0.1 --port 4179`, seguido de `SINUMO_PREVIEW_URL=http://127.0.0.1:4179 node tmp/verify-module-path-production.mjs`: confirma ausencia de controles DEV e independencia de la clave de simulación en la compilación pública.

Las capturas y el resultado se guardan en tmp/modules-review. No se añadieron dependencias ni contenido clínico.
