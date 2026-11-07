# Herramientas de desarrollo

`MODO DESARROLLO` abre el panel únicamente en el servidor de desarrollo.
`import.meta.env.DEV` protege la importación dinámica del panel; el build de
producción no contiene su interfaz, estilos ni la operación de borrado de prueba.

## Previsualización

Repetir onboarding crea una copia profunda de las respuestas y el perfil real,
en la primera etapa. Ir a una pantalla abre evaluaciones, consumo, personalización
o bienvenida. Durante una sesión de previsualización que no haya terminado,
los saltos conservan sus respuestas temporales. Repetir onboarding inicia una copia nueva.

La copia usa el reducer original y las pantallas existentes, sin adaptador de
persistencia ni acceso al guardado real. Su indicador de finalización comienza
vacío para recorrer todo el flujo, pero el indicador real no cambia. COMENZAR
termina la prueba en una pantalla de confirmación, sin abrir una Home de prueba
capaz de escribir registros. Salir descarta la copia y vuelve a la aplicación real.
No existe una acción para aplicar la copia a los datos persistentes.

El panel diferencia el estado de IndexedDB de la aplicación real y el uso de
memoria en la previsualización. Un error de IndexedDB no se presenta como un
guardado correcto ni como una conversión automática a almacenamiento en memoria.

## Restablecimiento explícito

Restablecer pide confirmación mediante una casilla y el botón ELIMINAR DATOS DE
PRUEBA. Después bloquea nuevas acciones/escrituras, espera la cola de guardado y
vacía los diez almacenes conocidos de `sinumo-local` (incluidos favoritos y preferencias) en una transacción atómica.
No elimina la estructura de la base, no enumera otras bases y no usa localStorage.

Solo después de `transaction.oncomplete` se remonta App con estado React inicial.
El inicio normal crea un perfil vacío y metadatos nuevos. Si falla el borrado,
se mantiene la sesión anterior y aparece el error; no se reinicia la aplicación.
Las escrituras fallidas antiguas se descartan únicamente tras un borrado exitoso.

Usar solo datos ficticios y revisar el origen del navegador: el restablecimiento
afecta todos los datos de SINUMO de ese origen, no otras aplicaciones.
