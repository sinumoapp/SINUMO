# Logros y notificaciones internas

- Definiciones: `src/data/achievements.js`. Única lista pública de seis logros, con categoría, icono, aspecto bloqueado/desbloqueado, requisito, condición y disponibilidad. Las tarjetas, el contador, las descripciones flotantes, las notificaciones y las opciones del laboratorio reutilizan esta lista. La colección muestra solo medalla, nombre y estado; mantener pulsado o usar el teclado permite consultar el detalle sin abrir un modal.
- `useSinumoStore` reconoce `state.onboarding.completed` tras guardar el snapshot real. Este estado solo se confirma mediante `completeOnboarding` desde bienvenida; editar perfil o avatares no lo activa. La misma reconciliación reconoce perfiles completos anteriores.
- IndexedDB versión 4 añade `achievements`, `notifications` y `notificationEvents` sin modificar los registros anteriores. `unlockAchievement` comprueba y guarda el logro y su aviso en una transacción. Las claves de eventos permanecen después de borrar el historial, evitando recreaciones. `createInternalNotification` admite futuros eventos con clave estable, sin implementar reglas adicionales.
- Solo los desbloqueos recién confirmados se añaden a la cola de avisos en memoria. Se persiste antes de mostrar el aviso; recargar conserva el historial sin reproducirlo. El aviso no marca la notificación como leída.
- Secuencia CSS: entrada 450 ms; apertura del candado a los 450 ms; revelación de color hasta 750 ms; un pulso de 750 a 1250 ms; rayos finitos durante 1400 ms; salida de 3400 a 3700 ms. Con movimiento reducido se muestra la medalla a color inmediatamente, sin efectos.
- El drawer reutiliza ProfileDrawer, reflejado a la izquierda. El borrado usa AnimatedDialog en la capa modal nativa. Solo se vacía `notifications`.
- `src/state/achievements.js` evalúa evidencias persistidas. Registro y emoción necesitan un día confirmado completo; cero cuenta, pendiente y «No lo sé» no cuentan. Diario de viaje cuenta siete fechas locales distintas, sin exigir consecutividad. Solo abrir un consejo desde la Home o biblioteca guarda evidencia de apertura en la clave `metadata/achievementEvidence`. Ver la tarjeta no cuenta. Favoritos se reconoce después de guardar un consejo válido, sin revocarlo al retirarlo.
- Las acciones reales evalúan después del guardado; la carga reconcilia datos anteriores sin deducir aperturas de consejos a partir de favoritos. Las fechas conocidas se conservan. Para evidencia antigua sin fecha original fiable se guarda `dateKind: recognized`, `occurredAt: null`, `recognizedAt` y se muestra «Reconocido el» con una aclaración. Los logros ya existentes conservan sus datos.
- Desarrollo: MODO DESARROLLO → LABORATORIO DE LOGROS. «Reproducir logro de prueba» usa `dev-animation-test`, separado del catálogo. Cada pulsación remonta únicamente la celebración con una clave incremental, cancela los temporizadores anteriores y empieza de cero. «Reiniciar animación» repite la selección anterior; el selector y las seis medallas permiten previsualizar logros reales sin desbloquearlos. La velocidad 0,5×/1×/2× aplica a CSS y temporizadores. El estado indica apareciendo/desbloqueando/celebrando/saliendo/inactiva; con movimiento reducido se presenta directamente a color.
- El laboratorio no importa APIs de persistencia, permanece en la capa del diálogo existente y espera si hay una cola real activa. El módulo se importa únicamente desde el panel lazy condicionado por `import.meta.env.DEV`, y no se incluye en producción.

Validación:

```text
npm.cmd run lint
npm.cmd run build
node --test tests/*.test.mjs
node tests/verify-achievements.mjs
```

La suite contiene 103 pruebas. La prueba de navegador usa Chrome headless y un perfil temporal aislado. Comprueba migración desde v3, lectura, cancelación/borrado, conservación de datos, foco, catálogo y modal, tamaños 320/360/390, modo oscuro y movimiento reducido. Ejecuta 100 reinicios y las seis previsualizaciones comparando toda IndexedDB antes/después. Verifica las acciones reales de onboarding, registro, emoción y NUMO; el hito de siete días usa seis registros ficticios persistidos y un guardado real. Comprueba los seis reconocimientos juntos y su cola secuencial, fechas de reconocimiento y ausencia de duplicados al recargar. Capturas y resultado: `tmp/achievements-review/`.

Para verificar la build, arrancar `npm.cmd run preview -- --host 127.0.0.1 --port 4178` y ejecutar el mismo script con `SINUMO_PREVIEW_URL=http://127.0.0.1:4178`. Este modo prueba que el laboratorio y el panel están ausentes, también con parámetros y hash de depuración.

No sustituye pruebas manuales con lector de pantalla, dispositivos físicos, instalación PWA o un despliegue real en Netlify. La suite existente emite una advertencia de puerto HMR compartido, sin fallos de pruebas.
