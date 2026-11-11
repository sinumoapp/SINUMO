# NUMONEDAS y contenidos educativos

## Separación de datos

La migración compatible de IndexedDB 4 a 5 crea cinco stores, sin borrar ni reemplazar los anteriores:

- `walletTransactions`: movimientos con ID único, tipo `earn`/`spend`, importe positivo, concepto, origen y fecha ISO. El saldo es la suma de ingresos menos gastos; no se guarda un contador mutable aislado.
- `walletClaims`: eventos ya concedidos o excluidos por la política inicial; incluye `policy:v1`.
- `walletPurchases`: una compra por ID de artículo, con precio pagado y referencia a la transacción.
- `walletInventory`: adquisición y estado equipado por ID de artículo.
- `educationProgress`: progreso REAL por ID, versión, criterio revisado y fecha. Actualmente permanece vacío porque no existen criterios aprobados.

La simulación reutiliza exclusivamente el store DEV existente en memoria/localStorage, clave `sinumo:dev:modules:v1`. No escribe en ningún store real. La compilación pública ignora esa clave y elimina los controles DEV. Las recompensas de prueba no se guardan como transacciones reales.

## Política de concesión inicial

`initializeWallet` ejecuta una transacción de lectura/escritura sobre las evidencias persistidas y las reclamaciones. En la primera activación registra, **sin abonos**, los eventos históricos verificables: onboarding ya terminado, registros completos ya confirmados y motivos ya existentes. Si el jardín no se puede leer, se excluye conservadoramente el premio inicial de motivos; sus datos no se borran. Esta política es `future-events-only`, con fecha de activación.

Los valores provisionales están centralizados en `src/data/numonedaEconomy.js`:

| Evento | NUMONEDAS | Unicidad |
| --- | ---: | --- |
| Onboarding nuevo completado | 50 | `reward:onboarding` |
| Primer registro nuevo confirmado | 20 | `reward:first-consumption-log` |
| Primer motivo nuevo | 20 | `reward:first-motive` |
| Actividad educativa real | 15 | `reward:education:<id>` |
| Módulo principal real | 50 | `reward:education:<id>` |

El onboarding y el registro se guardan en la **misma transacción atómica** que su reclamación y movimiento de monedas. Las transacciones concurrentes comparten el bloqueo de `walletClaims`; una concesión repetida no puede generar otro movimiento. Los logros existentes no conceden monedas, por lo que no se duplica el premio de un mismo evento.

El jardín conserva su almacenamiento existente. Solo se conecta un callback tras un guardado satisfactorio, que verifica que haya motivos persistidos y reclama una única recompensa. Si la aplicación se cierra en ese intervalo, la siguiente carga puede recuperar la concesión una vez, siempre que la política ya estuviese inicializada. No se copia texto de motivos ni otra información clínica al historial de monedas.

No hay recompensas por cigarrillo, por cada registro, por racha o por riego, ni descuentos por recaídas. No hay transferencias, compras con dinero real ni contenidos bloqueados por saldo.

## Billetera e inventario

Mi Perfil → **NUMO** muestra el vestidor, saldo, ayuda modal, catálogo por categorías, inventario e historial. El escenario usa NUMO oficial y una plataforma sobre un fondo digital CSS/SVG. Solo hay artículos provisionales de las cuatro categorías solicitadas. Todos están sin precio definido, sin assets utilizables y no disponibles; no se pueden comprar ni equipar. Seleccionar futuros recursos utilizables permite una vista previa temporal sin guardar ni gastar; comprar y equipar siguen pasando por los servicios atómicos existentes.

`purchaseCosmetic` valida el catálogo, gráfico aprobado, precio entero positivo y saldo dentro de una transacción que contiene movimientos, compra e inventario. Los dobles clics o pestañas concurrentes no duplican cargos y las compras competidoras no pueden sobregirar la billetera. `equipCosmetic` exige propiedad y un recurso utilizable: gorrito y disfraz completo se excluyen, el accesorio puede combinarse con un disfraz y una edición especial es exclusiva. Hay capas de representación preparadas; no existe un editor avanzado ni disfraces ficticios equipables.

Para habilitar compras reales faltan assets aprobados y utilizables, precios y compatibilidades revisadas. La billetera es local: sus validaciones evitan errores de la aplicación, pero no son una protección contra manipulación del dispositivo. La API de servicios y el libro de transacciones permiten reemplazar la autoridad por un backend en el futuro; no se ha implementado sincronización.

## Reproductor reutilizable

`EducationalVideoPlayer` recibe identificador, título, URL, subtítulos WebVTT, transcripción, responsable, disponibilidad, revisión, política opcional, finalización y regreso. Los tres módulos principales lo utilizan; las seis actividades no. El catálogo mantiene los IDs anteriores y todos sus recursos siguen en `null`, con revisión desactivada.

Se conservan los controles HTML5 para reproducción, pausa, progreso, volumen, subtítulos y pantalla completa, con un selector accesible de velocidades 0.75/1/1.25/1.5. No hay autoplay. El video solo se monta al entrar al módulo, utiliza `preload="metadata"`, se pausa al ocultar la aplicación y se pausa/libera al salir o sustituir la URL. Los errores ofrecen reintento. Para subtítulos en otro origen el servidor deberá autorizar CORS; no se añaden datos personales a ninguna URL.

El evento `ended` **no acredita nada por sí solo**. Una futura política debe tener ID, revisión explícita y una función `verify`, además de contenido real disponible y revisado. El servicio vuelve a validar el catálogo, orden y versión antes de guardar progreso y premio atómicamente. La concesión de monedas es una por nodo, no por cada revisión o nueva versión. Todavía no hay un criterio clínico ni un flujo real habilitado de completado educativo.

## Celebraciones

La simulación conserva la celebración existente de NUMO y adapta su cifra a 50/15, siempre marcada «Simulación». Las monedas reales muestran un aviso breve, omitible y con movimiento reducido. Este espera a modales, SOS, logros y racha; no crea notificaciones persistentes ni ventanas modales nuevas. Si se habilita progreso real de módulos posteriormente, su recompensa deberá presentarse en la misma celebración de finalización, sin generar un segundo aviso.

## Verificación

- `node --test tests/numoneda-education.test.mjs`: catálogo, importes, estados pendientes, saldo, recursos y URLs.
- `node tests/verify-numoneda-education.mjs`: Chrome aislado, migración 4→5, nueve nodos, aislamiento de la simulación, recompensas únicas, compras concurrentes e inventario.
- `SINUMO_EDUCATION_ONBOARDING=1`: escenario de onboarding nuevo con concesión única de 50.
- `SINUMO_EDUCATION_MEDIA=1`: archivo técnico silencioso generado únicamente en `tmp`, WebVTT y transcripción de prueba, controles, estados de error y limpieza al desmontar. No es contenido clínico ni se incorpora al catálogo. Pantalla completa se delega al navegador nativo; Chrome headless móvil puede denegar su activación y requiere comprobación en dispositivo físico.
- `SINUMO_PREVIEW_URL=<preview> SINUMO_EDUCATION_PRODUCTION=1`: comprueba que la compilación pública ignore progreso DEV y no permita acreditar videos ausentes.

En PowerShell se establecen estas variables mediante `$env:NOMBRE='valor'` antes del comando. Los escenarios crean perfiles temporales y no operan sobre los datos del navegador del usuario.
