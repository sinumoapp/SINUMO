# Tu próximo módulo

Home y el camino leen `learningPath` de `src/data/modules.js` y calculan sus estados mediante `educationalProgress` (`src/state/educationalProgress.js`). No hay un catálogo paralelo en Home. Los nombres y los iconos provienen del mismo nodo; ambas vistas renderizan `HomeIcon`.

El objetivo es el primer nodo principal pendiente. Las actividades previas deben completarse antes de que quede disponible: mientras tanto Home lo muestra como «Bloqueado», igual que el mapa. Cuando todos los módulos principales están completados, la tarjeta muestra el estado final aunque queden actividades posteriores.

El progreso real viene de `storage.data.wallet.educationProgress`, cargado desde IndexedDB. Solo cuentan registros con ID y versión vigentes. En DEV, la preferencia del laboratorio permite sustituir esa lectura por su almacenamiento aislado existente. `useEducationalProgress` suscribe Home al store de simulación; el mapa ya estaba suscrito. Las actualizaciones React del almacenamiento real también se reflejan sin recarga. En producción se ignora siempre la simulación.

La tarjeta navega a Módulos pasando un ID objetivo. El mapa espera a que termine la transición, desplaza el nodo a la zona visible y lo destaca/selecciona. El contenido no se abre automáticamente. Un objetivo bloqueado conserva el bloqueo y no muestra «Iniciar». El foco llega al botón disponible o al contenedor del nodo bloqueado. Se respeta movimiento reducido.

No se modifican persistencia, recompensas, logros ni criterios reales de finalización.

Verificaciones: `node --test tests/educational-progress.test.mjs`, `node tests/verify-next-module.mjs`, `npm run lint`, `npm run build`. El runner de navegador usa un perfil temporal independiente y comprueba los nueve avances simulados, los iconos, la navegación táctil, los bloqueos, el estado final, modo oscuro y la integridad de todos los stores de IndexedDB. Con `SINUMO_PREVIEW_URL` también comprueba la compilación de producción con datos DEV preexistentes que deben ignorarse.
