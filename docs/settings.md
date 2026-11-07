# Configuración y apariencia

El drawer conserva su orden y añade SINUMO Fácil inmediatamente antes de Configuración. Este acceso abre una pantalla provisional dentro de Home; no modifica el onboarding. Regresar a SINUMO normal vuelve a Inicio.

## Archivos principales

- `src/components/home/SettingsPage.jsx`: formulario accesible de apariencia, horario, sonido, volumen y catálogo de voces futuras.
- `src/state/preferences.js`: opciones, normalización, validación y resolución pura del tema.
- `src/hooks/useTheme.js`: aplica `data-theme` a `<html>`, escucha preferencias del dispositivo, foco y visibilidad. Programa un único temporizador hasta el siguiente límite de horario; no consulta la hora cada segundo, no provoca renders continuos y limpia todos sus listeners y temporizadores.
- `src/styles/theme.css`: tokens semánticos y adaptación nocturna de las vistas existentes. No utiliza filtros de inversión ni altera imágenes. El wordmark conserva sus colores y recibe una base clara para mantener legibilidad nocturna.
- `src/styles/settings.css`: formulario y acceso destacado del menú.

## Comportamiento

Las opciones son Claro, Oscuro, Automático según el dispositivo (valor inicial) y Horario personalizado. Se aplican después de **Guardar apariencia**, solo si termina correctamente la escritura. Un fallo conserva la apariencia anterior y muestra el error; se puede reintentar.

El horario inicial editable para usuarios nuevos es 21:00–07:00. Los horarios previamente guardados, incluso el anterior 20:00–07:00, se conservan. Usa la hora local del dispositivo, incluye el inicio y excluye el término; admite intervalos que cruzan medianoche o quedan dentro del mismo día. Fuera del intervalo se usa tema claro. No acepta horas iguales. Los horarios no son fechas ni se convierten a UTC. Al reabrir la app, recuperar foco, regresar a la pestaña, guardar un horario o alcanzar el próximo límite se recalcula la apariencia.

## Arranque sin destello de la interfaz

`public/theme-init.js` se carga como script clásico en el encabezado de `index.html`, antes de React y del primer contenido. Aplica la preferencia visual, la hora local o el tema del dispositivo. `src/services/themeCache.js` mantiene únicamente `{ version, theme, darkStart, darkEnd }` bajo `sinumo.theme-cache.v1` en localStorage. Es una caché visual derivada, nunca otra fuente de verdad: al leer IndexedDB y después de cada guardado exitoso se reconcilia con las preferencias reales. No incluye audio, nombres, respuestas, consumo ni otros datos personales. No se escribe una preferencia predeterminada durante la lectura para sustituir una guardada. El reset explícito también elimina esta clave propia después de completar el borrado de IndexedDB.

Si la caché está ausente, bloqueada o inválida, el arranque usa la apariencia del dispositivo y luego reconcilia con IndexedDB. No impide abrir la aplicación. Los cambios de tema no cambian claves de React ni reinician las animaciones de widgets o modales.

La paleta se controla mediante `--background`, `--surface`, `--surface-soft`, `--input-background`, `--text`, `--text-muted`, `--heading`, `--accent`, `--border`, `--on-accent` y tokens de advertencia, error y éxito. Los nombres anteriores (`--purple`, etc.) se mantienen compatibles con las pantallas existentes. Las emociones conservan sus identificadores, colores asociados y significado, con luminosidad atenuada sobre superficies oscuras.

## Persistencia

`sinumo-local` pasa de versión 2 a 3 con un almacén adicional `preferences`. Contiene `{ id: 'current', value: { theme, darkStart, darkEnd, soundEnabled, volume, voiceId } }`. La ampliación de campos no requiere otra versión ni reescribe registros existentes. Las preferencias se cargan con el adaptador existente y se guardan por su cola de escrituras, con confirmación real de la transacción. No hay almacenamiento remoto; localStorage se limita a la caché visual anterior.

El restablecimiento explícito de desarrollo también borra las preferencias de SINUMO, como el resto de sus datos locales; nunca afecta otras bases.

## Sonido y voces

El interruptor y el volumen 0–100% se guardan junto con las preferencias. Para usuarios nuevos el sonido está desactivado y el volumen inicial es 70%; no se reproduce ningún audio al activarlo o mover el control. Los dos botones de guardado conservan todas las preferencias del formulario. No se controla el volumen del teléfono.

`src/services/appAudio.js` proporciona un adaptador compartido. No existen reproductores ni archivos de audio actualmente. Para un reproductor futuro:

```js
import { appAudio } from './services/appAudio.js'
const unregister = appAudio.register(audioElement)
// Solo ante una acción explícita del usuario:
const played = await appAudio.play(audioElement)
// Al desmontar el reproductor:
audioElement.pause()
unregister()
```

`useAppAudio` sincroniza las preferencias guardadas. El adaptador aplica `volume / 100` y silencio a los reproductores registrados; al desactivar sonido también los pausa. Habilitar sonido nunca inicia reproducción automáticamente. Maneja rechazos de autoplay sin errores sin capturar. No crea objetos Audio en cada interacción ni sintetiza voces.

Las voces futuras usan IDs `female`, `male`, `felipe`, `benjamin`, con `available: false` y `sampleSrc: null`. Se muestran deshabilitadas y `voiceId` permanece null si nunca se eligió una. No hay grabaciones, muestras ni clonación. Queda pendiente incorporar archivos reales y un flujo para escuchar su muestra antes de habilitar su selección, además de desarrollar SINUMO Fácil.

## Comprobaciones

`tests/preferences.test.mjs` prueba modos, horas locales, siguiente límite, medianoche, intervalos diurnos, conservación de horarios y validación de volumen/voces. `tests/theme-bootstrap.test.mjs` compara el bootstrap y el tema definitivo para todas las horas y modos, incluso con caché inválida o bloqueada. `tests/app-audio.test.mjs` comprueba volumen, silencio y reproducción sin archivos ni audio real.

`node tmp/verify-settings.mjs` usa Chrome con un perfil temporal y datos ficticios para comprobar la migración 2→3, cuatro modos, persistencia, arranque con tema oscuro desde el HTML, un único temporizador sin polling por segundo, fallos de escritura, datos anteriores sin cambios, menú, SINUMO Fácil, temas, voces bloqueadas, guardado de sonido y volumen, recursos oficiales y anchos 320/360/390. Admite `SINUMO_PREVIEW_URL` para probar Vite preview.
