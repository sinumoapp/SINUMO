# Módulos: recorrido preliminar

La quinta pestaña de la barra inferior abre Módulos. Objetivos sigue disponible desde el menú lateral. El mapa y la vista interna conservan la pestaña Módulos activa y la barra expandida; Atrás regresa a Home o al mapa, respectivamente.

## Organización

- `src/data/modules.js`: catálogo estable (`medical`, `psychological`, `respiratory`) y estados `available`, `locked`, `completed`. Solo Médico está disponible como vista previa. No se registra progreso ni se escribe en IndexedDB.
- `src/components/home/ModulesPage.jsx`: mapa, tres círculos principales y dos hitos bloqueados después de cada módulo (seis en total), además de la pantalla provisional `ModulePreview`.
- `src/styles/modules.css`: colores, cápsula verde, recorrido SVG punteado, círculos con volumen y tamaños móviles.

Precontemplación es el título del recorrido educativo de muestra; no modifica ni sustituye la etapa clínica almacenada. La interfaz lo identifica como preliminar. La asignación de recorridos según etapa y el desbloqueo real quedan pendientes.

## Animación

La presión del botón usa CSS (`--module-flip-press: 120ms`, escala .96). La cara interior usa Web Animations API: un giro de 300 ms y oscilación amortiguada de unos 800 ms, total 1100 ms. Solo usa transformaciones y termina antes de abrir la vista provisional. Las capas separadas evitan competir por `transform`.

Una referencia bloquea las activaciones repetidas. Se espera la promesa `animation.finished`, sin temporizadores de navegación. Desmontar cancela la animación y su navegación pendiente. Con movimiento reducido se abre directamente, sin giro ni oscilación. No se agregaron dependencias.

## Pendiente

Contenido y revisión profesional, actividades reales, requisitos de acceso, relación con las etapas, progreso educativo persistente y criterios de completitud. Los estados actuales son únicamente visuales.

## Verificación

`node tmp/verify-modules.mjs` utiliza Chrome con perfil temporal y datos ficticios. Comprueba 320/360/390 px, teclado, bloqueo de módulos, seis hitos, foco, pestaña activa, doble pulsación, cancelación al salir y conservación exacta de los datos IndexedDB. También admite `SINUMO_PREVIEW_URL` para comprobar la compilación con Vite preview. No modifica datos del navegador habitual.
