# NUMO te acompaña

Están activos `home-tour-v1`, `garden-tour-v1`, `modules-tour-v1` y `progress-tour-v1`. `src/data/guidedTours.js` contiene sus configuraciones; `NumoGuidedTour` representa el único motor de diálogo y spotlight sobre la interfaz real. Reutiliza `Numo`, de modo que sustituir su imagen por un SVG en el futuro no cambia el motor. `SectionTour` comparte el botón de ayuda y el montaje del diálogo en las tres secciones nuevas.

`useGuidedTour` coordina una única sesión, espera a Home y sus animaciones, respeta las celebraciones/modales/SOS y evita aperturas simultáneas. El diálogo nativo vuelve inerte el fondo sin modificar los estilos ni el z-index de los widgets. El recorte SVG solo elimina la capa oscura sobre el objetivo. Las posiciones se miden al cambiar de paso, en scroll/resize y con un único ResizeObserver por recorrido; todas las suscripciones se limpian al cerrar. En móviles estrechos puede colocarse al lado de un widget alto; si falta espacio, el mensaje se puede desplazar también con teclado.

## Persistencia

Se utiliza la base existente `sinumo-local`, store `metadata`, registro `guided-tours`. Su `value` contiene claves como `home-tour-v1` con `{ id, version, status, updatedAt }`. La ausencia equivale a no visto; los estados son `in-progress`, `completed` y `skipped`. No se guarda cada paso. Una sesión interrumpida puede reiniciarse al abrir la aplicación. Repetir manualmente un tutorial ya finalizado no reemplaza su estado terminal por `in-progress`.

Las escrituras solo modifican ese registro. No hay migración de esquema, recompensas, logros ni cambios en consumo o racha. Se usa la cola de persistencia y su aviso/reintento existente ante errores. `preferences.autoTutorials` se normaliza a `true` en perfiles antiguos; desactivarlo no elimina el historial.

## Añadir un recorrido posteriormente

1. Añadir `data-tour-id` a los elementos originales de la sección.
2. Añadir una configuración con `id`, `version`, `title`, `farewell` y `steps` al catálogo. Cada paso contiene `id`, `target`, `message` y `preferredPlacement` (`top`, `bottom`, `left` o `right`). La versión del recorrido versiona todos sus pasos.
3. Si hay controles fijos que el diálogo debe evitar, incluir sus identificadores en `avoidTargets`.
4. Montar el mismo controlador y componente en la sección, pasando su referencia raíz y una condición `eligible` que excluya sus experiencias inmersivas. `ready` debe indicar que la interfaz y los datos están listos. Si se reutiliza la raíz al navegar, actualizar su `data-tour-section` para evitar restaurar el scroll de una sección anterior. Mantener una sola instancia activa.
5. Opcionalmente, un paso puede proporcionar `onAdvance({direction, stepId})`, que admite una promesa y puede devolver `false` para impedir el avance. Home no define estas acciones: nunca pulsa SOS ni abre el registro. El fondo permanece inerte; una futura interacción real con objetivos requerirá diseñar explícitamente ese modo.
6. Incrementar `version` únicamente cuando se quiera presentar una nueva versión automáticamente. SOS continúa sin tutorial obligatorio.

## Uso y verificación

El usuario puede repetir cada recorrido con **Ver tutorial** en Inicio, Mi jardín, Módulos o Mi progreso. En Configuración, **Mostrar tutoriales automáticamente** se guarda con **Guardar tutoriales**. Escape equivale a Omitir. Se devuelve el foco al botón de apertura manual y se restaura el scroll cuando corresponde. No se añadió otro menú de ayuda en Configuración: allí ya existía la preferencia global, no un selector de recorridos.

`node --test tests/guided-tours.test.mjs` comprueba configuración, estados, preferencias y geometría. `node tests/verify-guided-tour.mjs` comprueba el navegador con un perfil temporal aislado: recorridos, teclado, persistencia, dispositivos pequeños, tema oscuro, movimiento reducido, desaparición de objetivos y conservación de datos.

## Comportamiento de las secciones nuevas

- **Mi jardín (4 pasos):** escenario, agregar motivo, flor y regadera. Sin flores, el tercer paso explica la zona de plantación; sin necesidad de riego, el cuarto utiliza la regadera pixel art oficial como ilustración no interactiva dentro del diálogo. No hay motivos de demostración, escritura de posiciones ni cambio de fechas. El escenario amplio permite colocar el diálogo sobre la zona superior del paisaje, dejando el resto iluminado. Para una flor concreta se evita taparla.
- **Módulos (3 pasos):** primer tramo, primer nodo disponible según el progreso visible real/DEV e Iniciar. Se deriva una selección visual solo mientras el tutorial está activo, sin llamar al store de simulación ni al manejador de selección. Una selección legítima anterior se conserva. Si todo está completado, se explica Revisar en lugar de prometer contenidos disponibles.
- **Mi progreso (3 pasos):** gráfico de consumo real o estado vacío, filtros 7/30 días y pestaña Mi calendario. En reproducción manual desde ahorro/calendario se muestra temporalmente consumo; al cerrar se recuperan la vista y el apartado anteriores. El periodo nunca se cambia.

Los targets admiten una lista ordenada de alternativas. `data-tour-scroll` identifica un contenedor desplazable: se mide con `getBoundingClientRect`, se desplaza horizontalmente hacia el objetivo y el mismo listener de scroll capturado actualiza el spotlight. Se espera a que la flor completa sea visible; al cerrar se restaura el desplazamiento horizontal. Los obstáculos fijos pueden estar fuera de la raíz local (por ejemplo, la navegación inferior). No se duplican widgets ni se altera su z-index.

`node tests/verify-section-tours.mjs` comprueba los tres recorridos con un perfil temporal: primera visita, finalización, omisión, Escape, reproducción manual, preferencia desactivada, diálogo previo, selección temporal, filtros, jardín vacío y flor fuera de pantalla, riego intacto, modo oscuro, movimiento reducido, móvil/escritorio y conservación de todos los stores salvo el historial independiente de tutoriales.
