# Fecha de abandono y acompañamiento

`SinumoDatePicker` es un componente controlado: recibe `value` (YYYY-MM-DD) y
notifica cambios con `onChange`. No almacena respuestas de forma independiente.
«Tu consumo» continúa guardándolas en el estado compartido existente de React.
Vaciar la fecha no bloquea Continuar. Los demás campos y evaluaciones no cambian.

Se evaluó e incorporó `react-day-picker` 9.14.0: sus metadatos oficiales declaran
React >=16.8 y Node >=18, compatibles con React 19.3.1 y el entorno del proyecto.
La dependencia directa está fijada; date-fns y los adaptadores de calendario
llegan como dependencias transitivas, sin añadirlos directamente.

Referencias oficiales:
- https://daypicker.dev/changelog
- https://daypicker.dev/guides/input-fields

## Uso

Propiedades: `id`, `label`, `value`, `onChange`, `max`, `describedBy`, `invalid` y
`triggerRef` opcional para devolver el foco desde el mensaje contextual.

El botón del campo abre un calendario inline, sin modal ni bloqueo de la página.
DayPicker proporciona teclado, días deshabilitados, mes/año y etiquetas en español.
La vista usa lunes como primer día, selectores de mes y año, flechas mensuales y
un límite superior que incluye hoy pero excluye fechas futuras. El selector de
años comienza en 1900 y se amplía si un valor ya guardado es anterior.

Seleccionar, borrar o pulsar Escape devuelve el foco al campo. Se puede cerrar
también con su botón, haciendo clic fuera o avanzando con Tab fuera del selector.
La apariencia usa variables SINUMO y `src/styles/date-picker.css`.

## Fechas sin desplazamientos de zona horaria

`src/utils/dateOnly.js` valida las partes de una fecha y reconstruye un Date al
mediodía local. La serialización usa año, mes y día locales; nunca `toISOString`
para representar el día de abandono. El formato visible es `es-CL`. DayPicker usa
`noonSafe` para sus operaciones de calendario. Una segunda comprobación rechaza
fechas futuras o inválidas antes de llamar a `onChange`.

## Mensaje contextual

Solo seleccionar una fecha válida después de indicar Sí puede abrir el mensaje.
Una referencia de React recuerda si ya se mostró durante esta visita al formulario.
Cambiar otros campos no lo vuelve a montar. Cerrar, borrar o indicar No lo oculta,
sin reiniciar esa referencia. Regresar al formulario conserva la fecha y no muestra
un mensaje automáticamente; una nueva visita permite una nueva interacción explícita.

Es un recuadro `role=status` con anuncio amable (`aria-live=polite`), sin foco
automático ni modal. Al cerrarlo mediante su botón, el foco vuelve al campo. Solo
usa fade-in de 200 ms, suprimido con prefers-reduced-motion. No calcula abstinencia
ni interpreta riesgos o éxito clínico.

## Verificación

`tests/date-only.test.mjs` comprueba días inválidos, bisiestos, límites, formato,
serialización en varias zonas horarias y conservación de valores.
`tmp/verify-date-picker.mjs` prueba la aplicación real en Chrome sin interfaz,
con un perfil temporal independiente y datos ficticios: tamaños móviles, tacto,
teclado, foco, fecha opcional, acompañamiento una vez, borrado y regreso a editar.
Las capturas se guardan en `tmp/date-review/`.

La prueba detectó una referencia de foco no conectada en el diálogo existente de
«Saltar por ahora». Se corrigió para enfocar su primer botón (Volver), sin cambiar
su contenido ni su flujo de navegación.
