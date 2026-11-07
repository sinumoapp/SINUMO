# Home, seguimiento e IndexedDB — SINUMO 0.5

## Alcance implementado

Home reutiliza wordmark, perfil, NUMO estático, paleta, tipografía, botones y
transiciones. La barra inferior tiene cinco accesos funcionales. Relajación,
SOS y Objetivos son pantallas provisionales; SOS no se presenta como urgencias.
Gráficos muestra registros confirmados como texto, sin gráficas ficticias.
Próximo módulo está deshabilitado; Tiempo sin fumar sigue por definir.

La frase de NUMO procede del catálogo de 15 consejos provisionales. `useHomeClock`
mantiene el índice entre renderizados y secciones y lo cambia cada 900000 ms.
Sin etapa conocida rota solo consejos generales. El widget abre la lectura del
ID que estaba visible. Los relojes se limpian al desmontar; no hay notificaciones.
Consultar [NUMO y emociones](numo-emotions.md) para biblioteca, favoritos y ondas.

## Registro: un total por fecha

Se priorizó el total diario editable. Hora y desencadenante son metadatos, no
episodios sumables. No hay interfaz de episodios en esta fase; el almacén está
reservado. La clave primaria del registro es YYYY-MM-DD, por lo que editar usa
put sobre el mismo día y no suma una nueva fila.

Los días sin registro no tienen un cero implícito. Guardar pendiente conserva el
total sin incluirlo en indicadores. Para confirmar, se debe marcar la casilla
que declara el total completo y pulsar CONFIRMAR CONSUMO DEL DÍA. Se permite cero.
La confirmación de hoy cierra el día explícitamente por decisión del usuario;
no se cierra ni confirma automáticamente por pasar la medianoche.
Editar reinicia la casilla de confirmación. Guardar como pendiente un día antes
confirmado lo excluye de indicadores hasta reconfirmarlo.

El historial permite corregir días desde el inicio del seguimiento hasta hoy.
No se permiten fechas futuras ni datos anteriores al inicio; no se reconstruye
el historial desde una fecha de abandono previa a la instalación.
El registro es opcional y no condiciona el acceso a las secciones provisionales.

## Fórmulas puras (`src/state/tracking.js`)

- Precio unitario = precio / unidades por cajetilla, ambos válidos y positivos.
- Evitados de un día = max(0, referencia diaria - total confirmado).
- Evitados acumulados = suma de días válidos, confirmados y cerrados, dentro del seguimiento.
- Ahorro estimado = suma de evitados por el precio unitario de su período.
- El formato CLP se aplica solo al mostrar, con cero decimales visibles.

Una referencia cero, ausente o inválida no activa automáticamente la reducción.
Si no hay días suficientes se muestra Aún sin datos; no se confunde con un cero
calculado. Los días sin referencia se excluyen y se informa cuántos. Si faltan
precios para algún día elegible, el ahorro permanece sin datos, sin inventarlo.

La racha recorre fechas civiles consecutivas con consumo confirmado menor que
su referencia. Un día vacío, pendiente o con consumo igual/mayor interrumpe la
secuencia. Si hoy no está cerrado, se muestra la racha hasta ayer sin agregar hoy.
Se explica esa fecha de corte. Solo si todos los días de esa racha son cero se
utiliza DÍAS SIN FUMAR. Los ceros confirmados también se pueden contar por separado;
no representan un temporizador clínico ni toda la abstinencia desde el abandono.
Las fechas se recorren con el calendario local al mediodía, no dividiendo milisegundos entre 24 h.

## Fechas y referencias diferenciadas

- profileCreatedAt: creación del perfil local en el primer acceso.
- trackingStartedOn: día local de finalización del onboarding, fijado una vez.
- consumption.quitDate: fecha de abandono declarada y opcional, independiente.
- referencePeriods: referencia numérica procedente del campo exacto de consumo
  del onboarding, nunca inferida de un rango Fagerström.

Cada período contiene id, validFrom, daily, price y packSize. Cada registro guarda
referenceId. Los períodos existentes no se reescriben al guardar el perfil y las
correcciones conservan el ID de referencia. Una futura interfaz de precios debe
crear períodos nuevos; no sustituir el precio histórico de registros anteriores.

## Almacenamiento local

Se evaluó Dexie y se optó por IndexedDB nativo: la estructura actual requiere
pocas operaciones y no justifica otra dependencia. Referencia de implementación:
https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB

Base `sinumo-local`, versión 3. Actualización aditiva: solo crea stores ausentes,
sin clear, eliminación de registros ni reconstrucción de la base.

| Store | Clave | Contenido |
| --- | --- | --- |
| profile | current | avatarId, nickname, gender |
| clinical | current | respuestas, resultados y completitud de evaluaciones |
| consumption | current | datos originales del onboarding, incluida fecha de abandono |
| onboarding | current | completed, completedAt, pantalla, pregunta y omisiones |
| metadata | current | creación del perfil e inicio de seguimiento |
| referencePeriods | id | cantidades y precios numéricos por período |
| dailyRecords | date | total único, estado, cierre, referencia y metadatos opcionales |
| episodes | id | reservado; vacío en esta versión |
| favoriteTips | id | identificadores de consejos guardados, sin duplicados |
| preferences | id | apariencia global y horario local, separados de los datos clínicos |

`useSinumoStore` restaura el estado antes de decidir entre introducción, onboarding
pendiente y Home. Un onboarding completado abre directamente Home al volver.
Se reutiliza `createOnboardingSnapshot` y se conserva el reducer clínico existente.
Las escrituras se serializan; la interfaz espera transaction.oncomplete para
mostrar éxito y actualizar los registros/indicadores. Los errores quedan visibles,
con reintento específico del último intento fallido por tipo de dato/fecha.
Si falla la lectura inicial, no se sobreescriben los datos: se ofrece reintentar.
Las conexiones se cierran al cambiar la versión de la base desde otra pestaña.

No se utiliza localStorage ni se envían registros a servidores. Los datos dependen
del navegador y del origen (incluido el puerto del servidor en desarrollo).
No hay sincronización, copias de seguridad ni garantías frente al borrado de datos
del navegador. No se añadió un Service Worker de caché: persistencia de datos no
equivale a instalación u operación offline completa del shell de la PWA.
La resolución de conflictos entre pestañas y migraciones de futuras versiones
deberán revisarse cuando se amplíe el esquema.

## Verificación

- npm.cmd run lint
- npm.cmd run build
- node --test tests/*.test.mjs
- node tmp/verify-home.mjs (Chrome sin interfaz, perfil temporal y datos ficticios)

Pruebas de fórmulas: mínimos, ceros, exceso de consumo, días vacíos/pendientes,
precios inválidos, períodos históricos, rachas, ediciones y cambios de calendario.
La prueba de navegador finaliza un onboarding real para crear la primera referencia;
después usa un escenario ficticio de cinco días para revisar historial. Comprueba
persistencia al descartar y reabrir el documento, error de escritura/reintento,
todos los accesos, SOS, foco, ausencia de errores de consola y 320/360/390 px.

Pendiente: interfaz y decisiones para períodos de precio, episodios, gráficos
detallados, objetivos, contenido educativo y definición del contador clínico.
