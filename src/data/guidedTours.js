// All sections share the same engine and independent versioned histories.
// target/avoidTargets refer to stable data-tour-id attributes, never UI copy.
export const homeTour = {
  id: 'home-tour', version: 1, title: 'NUMO te acompaña',
  avoidTargets: ['home-navigation'],
  farewell: '¡Listo! Ya conoces lo principal. Estaré por aquí cuando me necesites. 💜',
  steps: [
    { id: 'home-savings', target: 'home-savings-widget', preferredPlacement: 'top', message: '¡Hola! Soy NUMO. 💜 Aquí puedes ver cómo evoluciona tu ahorro. ¡Toca este recuadro cuando quieras conocer más detalles!' },
    { id: 'home-record', target: 'home-record-consumption', preferredPlacement: 'top', message: 'Desde aquí puedes registrar tus cigarrillos y cómo te has sentido. ¡Cada registro te ayuda a conocer mejor tus hábitos!' },
    { id: 'home-sos', target: 'home-sos', preferredPlacement: 'top', message: '¿Tienes ganas de fumar? Este botón puede acompañarte con ejercicios y recursos para esos momentos.' },
  ],
}

export const gardenTour = {
  id: 'garden-tour', version: 1, title: 'NUMO te acompaña',
  farewell: '¡Tu jardín está listo para seguir creciendo contigo! 💜',
  steps: [
    { id: 'garden-welcome', target: 'garden-scene', allowOverlap: true, message: '¡Bienvenido a tu jardín! 🌷 Aquí cada flor representa algo importante para ti. ¡Puedes recorrerlo a tu ritmo!' },
    { id: 'garden-add', target: 'garden-add', preferredPlacement: 'top', message: '¿Hay algo que quieras cuidar o conseguir? ¡Escribe tu motivo y lo convertiremos en una flor!' },
    { id: 'garden-flowers', target: ['garden-flower', 'garden-scene'], preferredPlacement: 'top', message: '¡Toca una flor para recordar tu motivo! También puedes mantenerla presionada y moverla a otro lugar del jardín.' },
    { id: 'garden-water', target: ['garden-water', 'garden-scene'], preferredPlacement: 'top', message: 'Cuando una flor necesita agua, aparece una regadera. ¡Cuídala y podrás verla crecer!' },
  ],
}
export const modulesTour = {
  id: 'modules-tour', version: 1, title: 'NUMO te acompaña', avoidTargets: ['home-navigation'],
  farewell: '¡Cada paso cuenta! Te acompañaré durante tu recorrido. 💜',
  steps: [
    { id: 'modules-path', target: 'modules-path-start', message: '¡Este es tu camino de aprendizaje! Cada círculo representa un contenido que puedes explorar a tu ritmo.' },
    { id: 'modules-select', target: 'modules-available', message: '¡Toca un círculo disponible para seleccionarlo! Los siguientes se irán habilitando conforme avances.' },
    { id: 'modules-start', target: ['modules-start', 'modules-available'], message: 'Cuando quieras comenzar, pulsa Iniciar. ¡Podrás volver al camino después!' },
  ],
}
export const progressTour = {
  id: 'progress-tour', version: 1, title: 'NUMO te acompaña', avoidTargets: ['home-navigation'],
  farewell: '¡Ahora puedes explorar tu progreso cuando quieras! 💜',
  steps: [
    { id: 'progress-chart', target: ['progress-chart', 'progress-chart-alternative'], message: 'Aquí puedes conocer cómo ha cambiado tu consumo con el tiempo. ¡Los gráficos se construyen con tus registros!' },
    { id: 'progress-period', target: 'progress-period', message: 'Puedes cambiar el periodo para explorar diferentes momentos de tu recorrido.' },
    { id: 'progress-calendar', target: 'progress-calendar', message: 'En tu calendario puedes revisar los días registrados y las emociones que elegiste guardar.' },
  ],
}
export const guidedTours = { home: homeTour, garden: gardenTour, modules: modulesTour, progress: progressTour }
