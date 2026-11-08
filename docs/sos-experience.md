# Pulido de logros y experiencia SOS

## Celebración y scroll

Diagnóstico en Chrome, viewport de 320 px: la tarjeta tenía 119 px de alto y su `scrollHeight` variaba entre 126 y 149 px durante los rayos. `overflow: auto` en la tarjeta convertía el desbordamiento decorativo en una barra interna. El documento no necesitaba un bloqueo global.

`AchievementToast` ahora usa una capa fija en un portal de React y un contenedor independiente para los efectos, ambos con `overflow: clip`. El laboratorio conserva el mismo componente dentro de su escenario local. Solo el texto admite scroll si una ventana excepcionalmente baja lo requiere para mantenerlo accesible. El scroll de las páginas no se bloquea por la celebración.

## Colección de medallas

Las tarjetas muestran medalla, nombre y estado. `AchievementHint` sustituye el modal de detalle: una pulsación de 280 ms muestra la descripción; soltar, cancelar, perder captura, mover el puntero, hacer scroll, salir de la ventana o cambiar de pestaña la oculta. No se cancela el gesto nativo de scroll vertical.

El foco por teclado o Enter/Espacio muestra la misma información; Escape o perder el foco la cierra. Una descripción accesible enlazada con `aria-describedby` conserva el requisito y la fecha para lectores de pantalla. La tarjeta flotante se monta en un portal, mide el espacio disponible y prefiere el lado con más espacio; si no cabe, usa arriba/abajo y limita sus coordenadas al viewport. No modifica las definiciones ni las condiciones de los logros.

## SOS

`state/sosProcess.js` contiene el único controlador de fases. Usa un temporizador cancelable y un identificador de generación para ignorar callbacks obsoletos. No usa intervalos, IndexedDB, audio ni logros.

- Entrada: cuatro ondas coral escalonadas, 800 ms en total, desde el centro medido del círculo SOS antes de expandir la barra. Terminan en azul salvia.
- Frases: exactamente Prueba 1–4. Cada una pasa por entrada de 2200 ms, permanencia de 3200 ms y salida de 2200 ms.
- Respiración: tres ciclos de inspiración 4000 ms, pausa opcional 2000 ms y exhalación 6000 ms. El mismo estado determina texto, clase CSS, duración y clave del SVG. Las escalas de fin/inicio coinciden entre fases. Omitir una pausa en curso inicia directamente la exhalación.
- Finalización: mensaje y botón de regreso, sin registrar resultados ni desbloquear logros.

La vista SOS oculta e inhabilita el árbol habitual, conservándolo montado para no perder formularios sin guardar. Al salir se restauran sección, scroll, foco y navegación. X, Escape y Atrás cancelan la secuencia; el estado de historial se utiliza solo para la navegación local. El bloqueo de scroll del body dura únicamente lo que dura la vista inmersiva.

Al ocultar la pestaña se congela tanto el temporizador como la animación CSS; al volver se retoma el tiempo restante, sin saltar fases ni acumular callbacks. Movimiento reducido elimina ondas, desplazamientos y escalado, y mantiene cada frase legible durante 3200 ms. La respiración conserva los tiempos con instrucciones textuales. Hay variantes clara y oscura y una advertencia de demostración provisional, sin atribuir validez clínica.

## Verificación

```text
npm.cmd run lint
npm.cmd run build
node --test tests/*.test.mjs
node tests/verify-achievements.mjs
node tests/verify-sos-experience.mjs
```

La suite tiene 103 pruebas. El controlador se prueba con reloj simulado: tiempos exactos, orden, tres ciclos, pausa opcional, cancelación desde todas las fases, un único temporizador, segundo plano y movimiento reducido.

El recorrido Chrome completo usa tiempos reales y comprueba scroll de la celebración, pulsaciones, foco, límites y lados de las descripciones a 320/360/390/1100 px, ondas desde la barra retraída, salida con Atrás, cuatro frases, tres ciclos, sincronización texto/clase CSS, finalización, modo oscuro y movimiento reducido. Capturas y resultados: `tmp/sos-review/`.

Prueba corta de integración: establecer `SINUMO_SOS_SMOKE=1` y ejecutar el script SOS. Comprueba además la conservación de un formulario sin guardar y salida por X/Atrás/Escape. Para producción, iniciar Vite preview y establecer `SINUMO_PREVIEW_URL` con su URL; el script ejecuta esta prueba corta contra los archivos compilados, incluyendo ausencia del laboratorio.

No se han probado dispositivos físicos, lectores de pantalla reales, instalación PWA ni despliegue Netlify. El cambio de visibilidad y la limpieza de temporizadores se validan determinísticamente en el controlador; no se simula el congelamiento completo del proceso del navegador por el sistema operativo.
