const define = (id, title, description, category, icon, requirement, accent, ribbon) => ({
  id, title, description, category, icon, requirement,
  lockedAppearance: { desaturated: true, lock: true },
  unlockedAppearance: { accent, ribbon, gold: '#e9cc88' },
  unlockCondition: id, availability: 'available',
})

export const achievementDefinitions = [
  define('first-profile-created', 'Primer comienzo', '¡Creaste tu perfil, cada paso cuenta!', 'perfil', 'profile-star', 'Completa la creación inicial de tu perfil de SINUMO.', '#7535c5', '#63d8d3'),
  define('first-consumption-log', 'Mi primer registro', '¡Comenzaste a registrar tu consumo!', 'registro', 'notebook', 'Guarda tu primer registro de consumo confirmado; cero cigarrillos también cuenta.', '#326e95', '#63d8d3'),
  define('first-emotion-log', 'Conociéndome', '¡Reconocer cómo te sientes también es avanzar!', 'emociones', 'heart', 'Guarda una emoción en un registro confirmado. «No lo sé» no cuenta.', '#a43c78', '#dba8e5'),
  define('first-numo-tip-opened', '¡Hola, NUMO!', '¡Descubriste tu primer consejo de NUMO!', 'numo', 'speech-star', 'Abre un consejo de la biblioteca de NUMO.', '#4c168c', '#63d8d3'),
  define('first-numo-favorite', 'Mi rincón favorito', '¡Guardaste tu primer consejo para volver a él!', 'numo', 'bookmark-heart', 'Guarda un consejo de NUMO en favoritos.', '#815c25', '#ab69f5'),
  define('seven-recorded-days', 'Diario de viaje', '¡Ya registraste siete días de tu recorrido!', 'registro', 'calendar-seven', 'Confirma registros en siete fechas locales diferentes, consecutivas o no.', '#286f68', '#ab69f5'),
]

export const getAchievement = id => achievementDefinitions.find(item => item.id === id)
