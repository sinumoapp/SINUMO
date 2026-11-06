# Registro inicial de SINUMO

Prototipo: usar únicamente datos ficticios. El estado se conserva localmente en
IndexedDB. Home calcula reducción y ahorro estimado solo con registros confirmados
y referencias suficientes; consulta [Home y seguimiento](home.md).

## Instrumentos y revisión clínica

`src/data/instruments.js` contiene las seis preguntas de Fagerström y las cuatro
preguntas de Richmond. Se incorporaron conforme a la transcripción solicitada y
se contrastaron con el texto extraído de las referencias aportadas:

- Test-de-Fagerstrom.pdf: preguntas, alternativas, puntuaciones y clasificación.
- test_de_motivaci_n_para_dejar_de_fumar.pdf: preguntas, alternativas y puntuaciones.

`approved` habilita la interfaz con estas referencias; no certifica validación
clínica para uso en producción. No se incluyeron recomendaciones de tratamiento.
Richmond muestra únicamente el total, sin clasificación, conforme al alcance pedido.

Fagerström: 0–2 dependencia muy baja; 3–4 baja; 5 moderada; 6–7 alta; 8–10 muy alta.
La pregunta de cantidad conserva «11 a 20» y «20 a 30»: el límite 20 está solapado.
No se infiere una alternativa desde una cifra exacta, ni se rellena consumo desde
estos rangos. Revisar ese límite antes de incorporar una conversión automática.
La alternativa de tiempo conserva la redacción de la transcripción del usuario
«Más de 60 minutos» (el PDF contiene una errata «Más de 60 de minutos»).
La versión y su adecuación al contexto de uso deben revisarse antes del uso clínico.

Disposición al cambio implementa la clasificación de CPRC/DiClemente (1991),
adaptada a las preguntas solicitadas. Las respuestas, `readinessStage`,
`readinessEvaluatedAt` y la completitud se guardan por separado. Véase
`docs/readiness.md` para las reglas, adaptaciones y limitaciones clínicas.

## Estado, controles y resultados

`App` conserva el estado mediante `useReducer`; `src/state/onboarding.js` define
las actualizaciones y validaciones. Las respuestas originales se mantienen en
`answers`, los totales y clasificaciones en `results` y los tickets en `completed`.
Modificar una respuesta retira ticket y resultado hasta volver a completar.
Los datos de consumo no se modifican al guardar un cuestionario.

Los sliders son discretos. Su posición inicial es visual: no representa una
respuesta guardada. El texto permanece «Pendiente» hasta tocar o utilizar el
control; pulsar la primera posición también la registra. Las teclas de dirección,
Inicio y Fin permiten elegir valores. El rango nativo tiene una presentación
personalizada con puntos y etiquetas visibles, sin desplegables redundantes.
La cápsula inferior muestra la alternativa elegida. Sus tamaños y colores se
ajustan con las variables de `src/styles/instruments.css`.
Los grupos Sí/No usan radios sin selección inicial, con color, borde y ticket.
La pregunta sobre el cigarrillo más difícil de abandonar conserva sus textos.

Los campos condicionales ocultos se conservan, pero solo se valida la rama visible.
En disposición al cambio se eliminan las respuestas de ramas que dejan de
corresponder al modificar una respuesta anterior.
La fecha de abandono es opcional; si se escribe, debe ser real y no futura.
Los números de consumo permanecen como texto durante la edición para no convertir
campos vacíos en cero ni alterar el valor introducido.

## Transiciones

`src/state/pageTransition.js` controla el bloqueo y los temporizadores; el hook
`src/hooks/usePageTransition.js` lo conecta con React y prefers-reduced-motion.
Cada navegación conserva la pantalla de salida durante 225 ms; después actualiza
la página y ejecuta la entrada durante otros 225 ms. El encabezado y el fondo no
se animan. El contenido queda inert y la navegación bloqueada durante el cambio.
El foco pasa al título al finalizar la entrada. Al desmontar se cancelan los
relojes. Con movimiento reducido el cambio es inmediato y sin desvanecimientos.
Cambiar esta preferencia durante la salida confirma una sola navegación.
Las preguntas de disposición usan 200 ms por fase y 6 px de desplazamiento;
con movimiento reducido la pregunta cambia inmediatamente y los controles se
bloquean brevemente durante 200 ms para evitar respuestas por doble pulsación.

Confirmar un salto cambia de etapa sin completar evaluaciones pendientes. El
progreso muestra una, dos o tres posiciones de cinco para evaluaciones, consumo
y personalización. Las otras dos están reservadas. Después de la bienvenida,
COMENZAR finaliza el onboarding y abre MI ESPACIO SINUMO. Véase
`docs/personalization.md` para el perfil, la finalización y la persistencia pendiente.

## Verificación

- `npm.cmd run lint`
- `npm.cmd run build`
- `node --test tests/onboarding.test.mjs tests/onboarding-ui.test.mjs tests/instruments.test.mjs tests/transitions.test.mjs tests/readiness.test.mjs`

Las pruebas cubren extremos, todas las combinaciones de los dos instrumentos,
límites de clasificación, edición, controles de respuesta, consumo opcional,
conservación de valores, bloqueo de navegación y cancelación de temporizadores.
Las pruebas de interfaz usan renderizado y eventos simulados; no sustituyen la
revisión visual en navegador.

Comprobación manual: ENTRAR → completar cada evaluación → revisar resultados y
los tres tickets → Continuar → consumo → bienvenida → Atrás. Editar nuevamente
una evaluación y revisar que no aparezca un resultado antiguo al dejarla pendiente.
Probar ambos diálogos con Tab/Shift+Tab, Escape y devolución del foco.
Revisar 320, 360 y 390 px, orientación horizontal y zoom de 200 %.
