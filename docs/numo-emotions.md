# NUMO, emociones y entradas de Home

## Contenido y navegación

`data/numoTips.js` contiene 15 consejos de ejemplo, con IDs permanentes, seis
categorías, texto breve, explicación, acción opcional y etiquetas de etapa.
Todos tienen `source: null` y `reviewed: false`: textos, acciones y asignaciones
de etapa necesitan revisión profesional. No se añadió bibliografía inventada
ni contenido presentado como clínicamente aprobado. No hay IA ni chat.

`useHomeClock` conserva el intervalo de 15 minutos y lo limpia al desmontar.
Con etapa conocida prioriza coincidencias; sin etapa válida rota consejos
generales. La biblioteca mantiene acceso a todos. Al pulsar el widget, Home
captura el ID visible; la pantalla de lectura conserva ese ID aunque siga
transcurriendo la rotación. NumoAdvicePage ofrece lectura, biblioteca filtrable
y favoritos, con transiciones y regreso a Inicio. NUMO reutiliza su PNG oficial.

## Persistencia compatible

IndexedDB `sinumo-local` pasa de versión 1 a 2: la actualización solo añade
`favoriteTips`, con clave `id`. No borra ni reescribe almacenes anteriores.
Los favoritos guardan exclusivamente `{ id: 'numo-...' }`; las imágenes y los
textos permanecen en los assets/catálogo. El guardado utiliza la cola existente,
espera transaction.oncomplete y actualiza la interfaz tras éxito. Los errores
permiten reintentar; no se presenta un guardado fallido como favorito persistido.

Los registros diarios admiten `emotionId: string|null` y
`emotionScope: 'daily_general'`. Las filas anteriores sin estos campos siguen
siendo válidas. La edición conserva campos adicionales existentes, incluyendo
una futura colección emotionObservations. No se crean episodios ni se suman
cigarrillos al elegir una emoción. Las fórmulas de reducción, ahorro y racha
siguen dependiendo únicamente de los valores y estados que ya utilizaban.

Confirmar el selector añade la emoción al formulario. Se guarda definitivamente
al pulsar GUARDAR PENDIENTE o CONFIRMAR CONSUMO DEL DÍA; el modal lo explica.
Cambiarla exige revisar de nuevo la confirmación del total. Elegir 0 cigarrillos
no impide indicar una emoción. Cancelar/X/Escape conservan el valor previo.

## Animaciones y accesibilidad

EmotionPicker reutiliza AnimatedDialog y su cierre corregido: retiene el último
fotograma, cierra el diálogo nativo y ejecuta una sola confirmación. No agrega
temporizadores para ocultar parpadeos. El fondo oscuro exterior no cambia con
la emoción. Los iconos son SVG locales de HomeIcon; no se instaló Lucide.

`useEmotionWave` mide el centro del botón respecto al fondo real del modal.
El radio máximo se calcula con la distancia a sus cuatro esquinas. Una sola
capa usa clip-path durante 550 ms; cada selección invalida/cancela el efecto
anterior y la última determina el color final. La oscilación de 1900 ms mueve
solo el panel de fondo y su sombra (hasta 5 px verticales y 2 horizontales);
el contenido, foco y áreas táctiles quedan anclados. Las capas
de salida, fondo y onda son distintas y no compiten por transform.

Los ocho IDs, etiquetas y colores están en `data/emotions.js`. Hay texto, icono,
borde y check; no solo color. El campo es opcional. Movimiento reducido cambia
el color directamente y desactiva la onda, oscilación y entradas de widgets.
Las animaciones usan CSS/Web Animations API y se cancelan al desmontar, sin
loops de React ni nuevas dependencias.

`HomeWidgetEntry` aplica entrada de 360 ms, escala inicial .95 y retrasos de
70 ms. Sus claves son constantes; las actualizaciones de datos no reinician
la entrada. Entrar nuevamente a Home sí inicia otra secuencia. La capa exterior
anima la entrada y el botón interior la presión .98, sin transformaciones
competidoras. El foco permite mostrar un widget inmediatamente.

## Calendario emocional futuro

`state/emotionCalendar.js` exporta emotionCalendarDay. Distingue total diario
ausente, estado pendiente, cantidad explícita y cero confirmado. Devuelve la
emoción general y todas las observaciones/episodios recibidos, sin elegir una
emoción arbitraria ni atribuir causas. Aún no hay pantalla de calendario emocional
ni captura de episodios: el parámetro de episodios es una interfaz futura.

## Verificación

`tests/home-experience.test.mjs` comprueba catálogo, prioridad, compatibilidad,
fórmulas y adaptación al calendario. `tmp/verify-experience.mjs` crea una base
versión 1 con datos exclusivamente ficticios en un perfil temporal, comprueba
la migración, persistencia/reintento, lectura estable, colores, geometría,
selecciones rápidas, tamaños 320/360/390, cero confirmado y movimiento reducido.
También puede apuntarse a npm run preview mediante SINUMO_PREVIEW_URL.
