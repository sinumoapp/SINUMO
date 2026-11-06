# Personalización y finalización del onboarding

## Flujo implementado

Evaluaciones → consumo → personalización → bienvenida → MI ESPACIO SINUMO.
Completar consumo o saltarlo lleva a personalización. Todas las preferencias son
opcionales; Continuar usa valores genéricos cuando faltan datos. Atrás conserva
las selecciones y recorre bienvenida → personalización → consumo → evaluaciones.
Se reutiliza el controlador de transiciones, con 200 ms por fase en los pasos
nuevos y bloqueo de dobles activaciones, también con movimiento reducido.

Solo COMENZAR desde bienvenida guarda `onboarding.completed = true` y una fecha
ISO en `completedAt`, proporcionada por el evento. Después aparece una pantalla
principal mínima sin cabecera del onboarding, reinicio, widgets ni navegación.
Una segunda activación no sobrescribe la fecha. En la sesión actual, intentar
volver al onboarding finalizado mantiene la pantalla principal provisional.

## Perfil

El estado existente de App continúa conteniendo clínica y consumo. Se añadieron
dos objetos separados:

```js
profile: { avatarId: null, nickname: '', gender: null }
onboarding: { completed: false, completedAt: null }
```

Los campos se actualizan en el reducer, por lo que sobreviven al desmontaje de
las páginas y al regreso. Los valores se normalizan al continuar, sin cambiar
respuestas clínicas. No se introdujeron fórmulas ni puntuaciones nuevas.

`src/utils/profile.js` define saludos completos para hombre, mujer y otro, así
como el saludo neutral cuando no se selecciona género. No concatena terminaciones
ni modifica los textos existentes en otras pantallas. React renderiza el apodo
como texto, sin HTML. Se conservan tildes, emojis, mayúsculas y espacios internos;
solo se recortan espacios en los extremos. El límite es de 30 caracteres visibles
mediante Intl.Segmenter, con alternativa por puntos de código si no está disponible.
El contador aparece al alcanzar 24 caracteres. No se exige un nombre legal.

## Avatares

El catálogo `src/data/avatars.js` asocia nueve IDs estables (`avatar_01` a
`avatar_09`) con los PNG oficiales de `src/assets/images/avatars/`. Se conservan
los cuatro IDs previos. El componente compartido Avatar muestra las mismas
imágenes en personalización, perfil, Home y menú lateral; la franja del equipo
no se modifica. Los márgenes blancos se excluyen mediante un recorte circular
y ajustes CSS individuales, sin alterar los archivos originales.

Para incorporar futuros avatares, consultar [Avatares oficiales](avatars.md).

El modal usa dialog nativo, galería de tres columnas, radios, borde y check. La
selección es provisional hasta ELEGIR AVATAR. Cancelar, cerrar o Escape conservan
la selección anterior y devuelven el foco. Solo se guarda avatarId, no la imagen.

## Notificaciones

La fila muestra un switch deshabilitado con PRÓXIMAMENTE. No llama a Notification,
no pide permisos, no registra Service Workers ni guarda preferencias de autorización.

## Persistencia

No había IndexedDB al implementar esta sección. La fase Home ahora conecta el
perfil, las evaluaciones, el consumo y la finalización a IndexedDB mediante
`useSinumoStore`. Al reabrir, una finalización guardada abre directamente Home.
No se usa localStorage. Véase `docs/home.md` para el esquema y los errores de guardado.

`src/services/onboardingPersistence.js` prepara el contrato load/save para un
adaptador posterior. Sin adaptador, enabled es false, load devuelve null y save
devuelve false sin escribir nada. App no lo trata como almacenamiento funcional.

`createOnboardingSnapshot` produce un objeto serializable y separado en clinical,
consumption, profile y onboarding, con schemaVersion. Es una copia independiente;
el adaptador nativo en `src/services/indexedDb.js` ya realiza el almacenamiento
y la lectura en App, conservando el contrato genérico para usos posteriores.

## Pruebas y próxima fase

Las pruebas cubren saludos, Unicode, datos opcionales, seguridad de texto, perfil
conservado, fecha de finalización, invariantes clínicas y contrato de persistencia.
`tmp/verify-personalization.mjs` recorre los cuestionarios reales con datos ficticios,
selecciona y cancela avatares, revisa saludos, foco, notificaciones, consola y los
anchos 320/360/390. Capturas en `tmp/profile-review/`.

La edición fuera del onboarding está disponible desde Mi perfil en Home.
Siguen pendientes cuentas, push, recompensas y contenido de módulos educativos.
