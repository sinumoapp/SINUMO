# Respaldo y recuperación — inventario previo

Inventario realizado antes de escribir el exportador. No hay cuentas, tokens ni backend.

| Origen actual | Datos elegibles | Decisión |
| --- | --- | --- |
| IndexedDB `sinumo-local`, versión 5 | `profile/current` (avatar lógico, apodo, género, contacto), `clinical/current` (respuestas/resultados), `consumption/current`, `onboarding/current` | Incluir registros reales |
| Misma base | `referencePeriods`, `dailyRecords` (incluidas emociones), `episodes` (reservado; actualmente no se escriben episodios desde la UI) | Incluir datos reales; rechazar estructuras desconocidas |
| Misma base | `preferences/current` (tema, horario, sonido, volumen, voz, tutoriales) | Incluir; no hay otra configuración de accesibilidad persistida |
| Misma base | `metadata/current`, `achievementEvidence`, `guided-tours` | Lista cerrada; incluir fechas de seguimiento, evidencia e historial de tutoriales |
| Misma base | `favoriteTips`, `achievements`, `notifications`, `notificationEvents` | Incluir también evidencia de deduplicación |
| Misma base | `educationProgress`, `walletTransactions`, `walletClaims`, `walletPurchases`, `walletInventory` | Incluir progreso real, historial, concesiones únicas, compras y equipamiento; no solo saldo |
| localStorage `sinumo.motives-garden.v1` | Jardín versión 2; posiciones, textos, variantes, etapas y fechas | Incluir; conservar ausencia frente a jardín vacío |
| localStorage `sinumo:dev:modules:v1` | Simulación de módulos | Excluir por completo |
| localStorage `sinumo.theme-cache.v1` | Caché derivada del tema | Excluir; regenerar tras recarga |
| Estado React/contextos DEV | Registros históricos `developmentOnly`, gráficos ficticios, celebraciones de prueba, modales | Excluir; no son fuente de exportación |
| Recursos estáticos / navegador | Assets, videos, imágenes, service workers, cachés y sessionStorage | Excluir; regenerables, no se enumeran |

Solo se consulta esta base y esta clave de jardín. Los stores usan `id` como keyPath salvo `dailyRecords` (`date`). No se necesita migrar el esquema de IndexedDB. El formato de archivo tendrá versión propia, independiente de la base.

## Diseño de recuperación

IndexedDB y localStorage no tienen atomicidad conjunta. Se prepara un diario cifrado recuperable en `metadata/backup-restore-journal` (excluido del archivo) antes de reemplazar nada. La copia anterior se verifica después de persistirla. Los stores compatibles se reemplazan en una transacción, conservando el diario; después se escribe el jardín y se elimina el diario como confirmación final. Si hay error o cierre antes de confirmar, se recupera la copia anterior al arrancar, antes de cargar React y antes de reconciliar recompensas. Si la recuperación no puede terminar, se bloquea la carga en vez de mostrar datos mezclados.

Una sesión compartida de Web Locks permite usar varias pestañas normalmente; restaurar exige acceso exclusivo y rechaza la operación si queda otra sesión abierta. Sin Web Locks se permitirá exportar, pero no reemplazar datos. La UI suspenderá las escrituras de su cola durante las operaciones y recargará solo tras confirmar la restauración.

## Criptografía implementada

Web Crypto, AES-GCM-256 con etiqueta de 128 bits, IV aleatorio de 12 bytes y salt de 16 bytes. PBKDF2-SHA-256 con 600.000 iteraciones; parámetros acotados al importar para evitar trabajo abusivo. El encabezado del formato se autentica como AAD. Contraseña solo en memoria, nunca persistida. Referencias: [OWASP PBKDF2](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2), [Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/encrypt), [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API).

El contenedor solo admite `format`, `version`, `crypto` y `ciphertext`. La fecha de creación, cantidades, perfil y demás metadatos personales quedan dentro del cifrado. El encabezado se autentica con AES-GCM. El formato 1 admite entre 600.000 y 1.200.000 iteraciones; cambiarlo requiere revisar compatibilidad y pruebas, sin rebajar silenciosamente la protección en dispositivos lentos. No se guarda contraseña ni clave exportable. JavaScript no permite garantizar el borrado inmediato de strings ya gestionados por su recolector; se limpian los campos y los buffers de texto codificado cuando dejan de necesitarse.

## Validación y reemplazo

`backupSchema.js` fija los stores, claves y versiones admitidos. Rechaza claves duplicadas, campos secretos/DEV, referencias inexistentes, teléfonos que no estén normalizados, fechas inválidas, tipos incompatibles, inventario sin compra, saldo negativo y concesiones que no concuerden con sus transacciones. Conserva `walletClaims`, `notificationEvents`, logros y evidencia; no ejecuta eventos educativos ni recompensa el hecho de restaurar. Si un evento histórico con política de monedas inicializada carece de su evidencia única, el archivo se rechaza en lugar de otorgar una recompensa al arrancar.

Límites: archivo de 16 MB, contenido descifrado de 10 MB, 30.000 filas en conjunto, 1.000 plantas y profundidad JSON acotada. Las versiones futuras se rechazan. `migrateBackupPayload` es el punto de entrada para migraciones explícitas; esta primera versión solo admite esquema interno 1 / base 5. No fusiona historiales. Los metadatos internos no elegibles del dispositivo destino se conservan.

La copia recuperable usa una clave AES-GCM nueva, no extraíble, guardada como `CryptoKey` en el diario local. Se comprueba su persistencia descifrándola después de releerla. Si el navegador no puede guardarla, se impide el reemplazo. Las escrituras de respaldo/recuperación solicitan transacciones con durabilidad `strict`; si el navegador no lo admite, no se permite reemplazar datos. Después de escribir se releen los stores y se comprueba también el valor del jardín antes de eliminar el diario. Una transacción completa no equivale a una garantía contra fallos físicos del almacenamiento.

`useSinumoStore` espera las escrituras pendientes y bloquea las nuevas durante la operación. Cada pestaña de esta versión mantiene una sesión compartida; exportar con Web Locks y restaurar piden exclusividad. Sin Web Locks solo está permitida la creación, mediante una lectura transaccional y comprobación de que el jardín no cambió. El diario se recupera antes de cargar perfil, inicializar la billetera o reconciliar logros. Tras éxito se invalida la caché derivada del tema y se recarga; no se mezclan snapshots viejos y nuevos de React.

## Uso manual

1. Abrir Configuración → Respaldo y recuperación → Crear respaldo.
2. Introducir una contraseña de 12–128 caracteres, preferiblemente una frase no predecible, y repetirla. El botón permite mostrarla u ocultarla.
3. Crear y descargar. Con File System Access se ofrece el destino al inicio; en otros navegadores se usa Blob y enlace de descarga. La alternativa informa que la descarga se solicitó, no que el usuario la guardó definitivamente.
4. Conservar archivo y contraseña por separado. Es un respaldo manual, sin servidor.
5. En el dispositivo destino, cerrar otras pestañas de SINUMO y elegir Restaurar respaldo. Seleccionar `.sinumo`, introducir contraseña y desbloquear.
6. Revisar fecha, versión, cantidades y existencia de perfil/inventario. Marcar la confirmación y pulsar Reemplazar datos. La recarga ocurre únicamente después de completar y verificar las escrituras.

## Pruebas y límites pendientes

- `node --test tests/backup.test.mjs`: cifrado, parámetros autenticados, nonce/salt nuevos, contraseñas incorrectas, corrupción, tamaño, versiones, tipos, identificadores, relaciones de billetera y clave interna no extraíble.
- `node tests/verify-backup.mjs`: descarga real en Chrome aislado e importación en un segundo contexto independiente; consumo, fechas, emociones, contacto, jardín, educación, saldo, historial e inventario; doble clic, confirmación, teclado y móvil oscuro. Inyecta cuota de localStorage, aborto transaccional, fallo de copia, fallo de rollback y cierre simulado antes del commit. Verifica recuperación al arrancar, bloqueo por otra pestaña y ausencia de nuevas monedas al recargar. Nunca usa el perfil habitual del desarrollador.
- No es una auditoría criptográfica externa. No se ha probado en teléfonos Android/iOS físicos; falta validar los selectores y destinos de descarga específicos de Safari/PWA, así como tiempos de PBKDF2 en dispositivos lentos.
- En una instalación nueva es necesario llegar a Configuración mediante el onboarding existente; esta entrega no añade un acceso de recuperación fuera de Configuración.
- La copia interna protege frente a fallos de esta restauración, no frente al borrado/evicción del almacenamiento del navegador ni frente a un dispositivo/origen comprometido. Las pestañas antiguas anteriores al protocolo de sesiones no cooperan: deben cerrarse y actualizarse antes de restaurar.
- No hay cuentas ni verificación remota de saldo. Una persona con control de su dispositivo/contraseña puede fabricar un archivo coherente; el cifrado autentica el archivo, no certifica que un evento clínico haya ocurrido. El inventario y los IDs de contenido/catálogo deben ser compatibles con la versión destino.

Verificación de esta entrega: lint y build correctos; 5 pruebas críticas de respaldo y la prueba de navegador entre dos perfiles pasan. Suite unitaria completa: 127/129; permanecen dos fallos ajenos al respaldo, en `home-experience.test.mjs` (calendario de emociones) y `onboarding-ui.test.mjs` (SSR de `useModuleSimulation` sin `getServerSnapshot`).

Archivos: `backupSchema.js` valida el contrato; `backupCrypto.js` cifra/descifra; `backupStorage.js` lee, prepara, reemplaza y recupera; `dataSession.js` coordina pestañas; `backupRecoveryStartup.js` carga la recuperación solo si hay diario; `backupDownload.js` entrega el archivo; `BackupSettings.jsx` y `backup.css` implementan la UI. Integraciones acotadas en SettingsPage, Home (paso del callback) y useSinumoStore (cola, bloqueo y recuperación previa a lectura). No se modifica el esquema de IndexedDB ni los sistemas de recompensas.
