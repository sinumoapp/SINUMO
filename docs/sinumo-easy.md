# SINUMO Fácil

Es una presentación de los mismos datos locales. No crea perfiles ni almacenes nuevos y no ejecuta otro onboarding. La preferencia `preferences.interfaceMode` admite `normal` (predeterminada en perfiles/respaldos antiguos) y `easy`, guardada por `storage.setPreferences` en IndexedDB. Está admitida en el contrato del respaldo cifrado sin cambiar la versión del formato.

Se activa desde el acceso existente del menú lateral o el botón nuevo de Configuración. El regreso a normal es visible en todas las pantallas. Los errores de guardado mantienen el modo anterior y muestran un mensaje. La navegación normal y sus tutoriales se desmontan mientras Fácil está activo; las instrucciones de Fácil quedan visibles sin spotlight ni recorridos obligatorios.

## Componentes

- `EasyMode`: inicio con NUMO oficial, cuatro acciones, navegación local breve y regreso a normal. `Home` conserva el único controlador SOS y muestra la misma experiencia en ambos modos.
- `EasyRecord`: total de **hoy**, según la fecha local suministrada por `useHomeClock`. El modelo existente es un registro `dailyRecords` por fecha, no episodios. Usa `recordErrors` y `storage.saveRecord(values, true, { deferCelebrations: true })`; la misma capa prepara referencias, fechas ISO, emociones y recompensas únicas. Cero es un valor confirmado válido. El registro anterior no cambia sin la casilla explícita de reemplazo. Se conservan la hora y emoción existentes salvo cambios de la persona. La emoción se ofrece mediante el selector compartido dentro de una opción desplegable. Hay bloqueo síncrono contra doble envío y mensaje de éxito persistente; las celebraciones quedan sin presentar en esta interfaz, sin afectar los datos o recompensas reales ya guardados.
- `EasyLearn`: filtra `learningPath` por `kind: module` y usa `useEducationalProgress`, igual que Home/Módulos. No hay catálogo paralelo. Médico, Psicología y Respiratorio conservan sus IDs, iconos y bloqueos por las actividades intermedias. Los módulos permitidos abren el único `EducationalVideoPlayer`, con `variant="easy"` para el regreso y estado pendiente. No recibe un control de simulación. No acredita videos vacíos ni inventa actividades. El laboratorio puede reflejarse con una etiqueta explícita en DEV; en producción solo cuenta progreso real.
- `EasyProgress`: usa `getDailyProgress` y `getSavingsProgress`. Las cifras corresponden a 7 o 30 días, con fechas visibles. Se suman solo totales confirmados; el ahorro y los evitados son las mismas estimaciones del modo normal. Distingue cero, consumo, ausencia y pendiente. Con dos días confirmados ofrece una sola tabla de evolución con barras simples, sin transformar días ausentes en ceros.
- `EasyInstruction` + `easyInstructions`: texto siempre disponible y grabación opcional. Todos los audios actuales son `null`/no disponibles, sin botones vacíos ni recursos ficticios. Para incorporar una grabación real se completa `audioUrl` y `audioAvailable`; aparecen controles de escuchar, pausar y repetir con acciones explícitas. Se detiene y libera el elemento al salir. No hay voz sintética ni reproducción automática.

## SOS y accesibilidad

No se modifica la secuencia, los tiempos, la respiración ni el contacto. `useSosTransition` recuerda el botón real de apertura para devolver foco y posición tanto en normal como en Fácil. Llamar continúa requiriendo un clic explícito en el enlace validado del contacto.

Se utilizan los tokens globales de tema, Nunito y unidades `rem`, sin configuración de tema paralela. Botones principales de al menos 88px y resto de controles de al menos 48px. El contenido admite scroll vertical y texto al 200%; los contadores se distribuyen en dos filas para dejar espacio al número y a los textos. Se conserva el foco visible, etiquetas y avisos accesibles. Los audios y el reproductor usan controles reales y se limpian al desmontar.

## Validación

`node --test tests/easy.test.mjs` comprueba preferencia compatible con respaldos, semántica de los cálculos y descriptores sin audios. `node tests/verify-easy.mjs` usa un perfil aislado: activación desde Configuración/menú, cuatro accesos, cero, edición confirmada, envío rápido, mismo SOS/contacto/foco, requisitos educativos, jugador compartido, consistencia entre modos, recarga, cifrado de la preferencia, móvil/oscuro/texto ampliado/movimiento reducido y consola limpia. `SINUMO_PREVIEW_URL` permite ejecutar el recorrido contra el build.

No se han probado teléfonos Android/iOS físicos. Los contenidos clínicos y audios continúan pendientes de sus recursos y criterios reales; este modo no los acredita por sí solo.

Verificación de esta entrega: lint y build correctos; las 3 pruebas unitarias específicas de Fácil y las 5 de respaldo pasan. El recorrido de navegador pasa en desarrollo y contra el build de producción. Suite general: 130/132, con los dos fallos existentes de calendario de emociones y SSR del widget de módulos. Las futuras grabaciones se pausan al ocultar la aplicación o al entrar en SOS.
