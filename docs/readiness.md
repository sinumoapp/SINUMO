# Disposición al cambio: algoritmo y alcance

Referencias consultadas para esta implementación:

- CPRC, University of Rhode Island, Adult Stage of Change (Short Form):
  https://web.uri.edu/cprc/measures/smoking/adult-stage-of-change-short-form/
- NCI, Stages, apartado Measuring Stage y apéndice B:
  https://cancercontrol.cancer.gov/brp/research/constructs/stages

El CPRC cita DiClemente y colaboradores (1991). La página del NCI es material de
referencia archivado: advierte que ya no se mantiene actualizado.

## Reglas implementadas

`src/state/readiness.js` contiene el clasificador puro `classifyReadiness`.
No utiliza fechas, estado de React, consumo de otros formularios ni efectos.

| Situación declarada | Intención | Intento de 24 h en el último año | Clave |
| --- | --- | --- | --- |
| Fuma actualmente | No en los próximos 6 meses | No se pregunta | precontemplation |
| Fuma actualmente | Dentro de 6 meses, fuera de 30 días | No se pregunta | contemplation |
| Fuma actualmente | Dentro de 30 días | No | contemplation |
| Fuma actualmente | Dentro de 30 días | Sí | preparation |
| Dejó de fumar hace menos de 6 meses | No se pregunta | No se pregunta | action |
| Dejó de fumar hace 6 meses o más | No se pregunta | No se pregunta | maintenance |
| Nunca fumó | No se pregunta | No se pregunta | not_applicable |
| Datos insuficientes, desconocidos o ramas incoherentes | — | — | indeterminate |

No se clasifica como acción por reducir el consumo si la persona sigue fumando.
La fecha de evaluación se proporciona en el evento Completar; no se genera en el
clasificador. Sin fecha válida o con un resultado indeterminado, no se completa.
No corresponde sí permite finalizar la evaluación: no significa ser exfumador.

## Adaptaciones explícitas

- El formulario original pregunta el número de intentos de al menos 24 horas.
  Por solicitud del proyecto se pregunta Sí/No: si existió al menos uno. Se
  conserva ese criterio binario para preparación.
- Se presenta intención antes de preguntar por el intento, para omitir la última
  pregunta cuando no modifica la clasificación.
- El CPRC escribe acción dentro de los últimos 6 meses y mantenimiento hace más
  de 6 meses. Esta interfaz utiliza los intervalos pedidos por el usuario:
  menos de 6 y 6 o más. Exactamente 6 meses corresponde aquí a mantenimiento.
  Debe revisarse esta convención al validar clínicamente la adaptación.
- Las preguntas y explicaciones en español son una adaptación de interfaz;
  no se afirma que constituyan una traducción validada en población chilena.

## Navegación y conservación de datos

`readinessView` conserva la pregunta visible separada de las respuestas. Cada
respuesta se guarda inmediatamente; el controlador compartido difiere solo el
cambio de pregunta durante 200 ms y ejecuta otros 200 ms de entrada. El encabezado
y la barra general permanecen fuera de la animación. Se utiliza un desplazamiento
de 6 px y se lleva el foco al título de la pregunta al terminar la transición.

El bloqueo síncrono impide que una segunda pulsación cambie otra respuesta
durante la transición. En movimiento reducido se cambia inmediatamente, sin
animaciones, manteniendo un bloqueo de controles de 200 ms para el doble clic.
Los temporizadores se cancelan al desmontar y al activar movimiento reducido.

Atrás recorre únicamente la ruta activa. Volver no borra respuestas. Modificar
una situación elimina intención e intento; modificar intención elimina el
intento anterior. Se invalidan etapa guardada, fecha y ticket hasta completar.
Volver a elegir la misma respuesta conserva los datos correspondientes.
Una evaluación finalizada vuelve a abrir su resultado, desde donde Atrás permite
consultar y modificar respuestas anteriores.

## Coherencia y limitaciones clínicas

Los avisos comparan las respuestas actuales con «Tu consumo» y, para quien indica
que nunca fumó, con respuestas incompatibles de Fagerström. También pueden
comparar el intervalo declarado con una fecha válida de abandono ya registrada.
La cantidad diaria habitual puede ser histórica: no se considera contradictoria
por sí sola si la persona ha dejado de fumar. La fecha es opcional y no se inventa.

Los avisos piden revisar los datos; no corrigen ningún formulario ni sustituyen
la situación elegida. Si se completa una evaluación con avisos, la clasificación
sigue siendo orientativa y se basa únicamente en sus respuestas. No implica que
las contradicciones hayan quedado resueltas ni una confirmación clínica.

La etapa es una descripción de respuestas en una fecha, no un diagnóstico ni una
medida de progreso real. El criterio clásico exige un intento previo para
preparación: una persona que planea su primer intento en 30 días puede quedar
en contemplación. Se conserva la regla en vez de cambiarla silenciosamente.
El NCI explica limitaciones de medición y sensibilidad a la redacción y los plazos.
Se requiere revisión profesional de la adaptación antes de utilizarla clínicamente.

No se calculan días exactos de abstinencia ni se desarrollan módulos educativos.
Las claves estables preparan futuras recomendaciones, sin bloquear contenido.
No hay persistencia, servidores ni localStorage. Usar solo datos ficticios.

## Pruebas

`tests/readiness.test.mjs` cubre las cinco etapas, nunca fumó, indeterminada,
las rutas, Atrás, poda de ramas, fecha y conflictos. Las pruebas de interfaz
verifican las opciones y resultados renderizados y el evento Completar.
Las de transiciones cubren temporizadores, bloqueo inmediato, conservación de
respuestas, desmontaje y movimiento reducido. No sustituyen una revisión visual
y de teclado en un navegador real.
