# Avatares oficiales de SINUMO

El catálogo único es `src/data/avatars.js`. Cada entrada tiene `id`, `label`,
`image` y `crop`. Los nueve PNG se encuentran en `src/assets/images/avatars/`.
Los IDs iniciales avatar_01–avatar_04 se conservaron y se añadieron avatar_05–09.

`Avatar.jsx` se reutiliza en el selector, la vista previa del perfil, Home y el
menú lateral. El perfil sigue guardando solo `avatarId` mediante la persistencia
existente. No requiere migración ni guarda URLs o imágenes en IndexedDB.

## Encuadre y tamaños

Los originales son cuadrados de 1254 px y contienen márgenes blancos distintos.
El componente usa un contenedor de proporción 1:1, border-radius 50%, overflow
hidden y una imagen al 100% con object-fit cover. `crop.scale` amplía de manera
uniforme y `crop.x`/`crop.y` centran cada círculo pastel. Los ajustes se aplican
con transform y variables CSS; no se reescriben ni duplican las imágenes.

La galería tiene tres columnas y avatares de aproximadamente 72–88 px; la vista
previa principal mide 112 px y Home 44 px. El menú mantiene sus tamaños existentes.
La selección conserva borde, check, radios accesibles, confirmación y cancelación.
Los nombres son accesibles mediante aria-label en los radios, sin etiquetas
visuales bajo las ilustraciones. La flotación y las transiciones se documentan
en [Interacciones y ventanas](animations.md).

## Agregar otro avatar

1. Añadir el PNG oficial a `src/assets/images/avatars/`.
2. Añadir una entrada en `src/data/avatars.js` con un ID nuevo y permanente,
   por ejemplo avatar_10. No renombrar ni reutilizar IDs existentes.
3. Asignar su archivo mediante `new URL('../assets/images/avatars/avatar-10.png',
   import.meta.url).href`, un label y su encuadre crop.
4. Empezar con scale 1 y x/y 0%. Ajustar solo si el original tiene márgenes;
   revisar que el fondo pastel llene el círculo y el personaje conserve su encuadre.

El selector toma automáticamente las entradas del catálogo. No hay que agregar
imágenes en Home ni en el menú. Sin una selección, se conserva el marcador neutro.
