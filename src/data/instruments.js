// Transcripción de las referencias aportadas por el usuario para este prototipo.
// approved habilita la interfaz; no equivale a validación clínica para producción.
const yesNo = [{ value: 'yes', label: 'Sí', score: 1 }, { value: 'no', label: 'No', score: 0 }]
const likelihood = [
  { value: 'no', label: 'No', score: 0 },
  { value: 'doubtful', label: 'Dudoso', score: 1 },
  { value: 'likely', label: 'Probable', score: 2 },
  { value: 'yes', label: 'Sí', score: 3 },
]

export const instruments = {
  fagerstrom: {
    title: 'Fagerström', subtitle: 'Dependencia a la nicotina',
    approved: true, source: 'Test-de-Fagerstrom.pdf (referencia aportada por el usuario)', expectedQuestions: 6,
    questions: [
      { id: 'cigarettes', text: '¿Cuántos cigarrillos fuma al día?', control: 'slider', options: [
        { value: 'tenOrLess', label: '10 o menos', score: 0 },
        { value: 'elevenToTwenty', label: '11 a 20', score: 1 },
        { value: 'twentyToThirty', label: '20 a 30', score: 2 },
        { value: 'thirtyOneOrMore', label: '31 a más', score: 3 },
      ] },
      { id: 'firstCigarette', text: '¿Cuánto tiempo pasa desde que se levanta hasta que fuma su primer cigarrillo?', control: 'slider', options: [
        { value: 'underFifteen', label: 'Menos de 15 minutos', score: 3 },
        { value: 'aroundThirty', label: 'Cerca de 30 minutos', score: 2 },
        { value: 'aroundSixty', label: 'Cerca de 60 minutos', score: 1 },
        { value: 'overSixty', label: 'Más de 60 minutos', score: 0 },
      ] },
      { id: 'morning', text: '¿Fuma más en las mañanas?', control: 'yesNo', options: yesNo },
      { id: 'prohibited', text: '¿Encuentra difícil no fumar en lugares donde está prohibido? (hospitales, cines, bibliotecas, entre otros)', control: 'yesNo', options: yesNo },
      { id: 'hardest', text: '¿Qué cigarrillo le desagrada más dejar de fumar?', control: 'choice', options: [
        { value: 'first', label: 'El primero del día', score: 1 },
        { value: 'other', label: 'Cualquier otro', score: 0 },
      ] },
      { id: 'sick', text: '¿Fuma aunque esté enfermo y tenga que pasar la mayor parte del tiempo en cama?', control: 'yesNo', options: yesNo },
    ],
  },
  richmond: {
    title: 'Richmond', subtitle: 'Motivación para dejar de fumar',
    approved: true, source: 'test_de_motivaci_n_para_dejar_de_fumar.pdf (referencia aportada por el usuario)', expectedQuestions: 4,
    questions: [
      { id: 'wish', text: '¿Le gustaría dejar de fumar si pudiera hacerlo fácilmente?', control: 'yesNo', options: [
        { value: 'no', label: 'No', score: 0 }, { value: 'yes', label: 'Sí', score: 1 },
      ] },
      { id: 'desire', text: '¿Con qué ganas de 0 a 3 quiere dejarlo?', control: 'slider', options: [
        { value: 'none', label: 'Nada', score: 0 }, { value: 'little', label: 'Poca', score: 1 },
        { value: 'quite', label: 'Bastante', score: 2 }, { value: 'much', label: 'Mucha', score: 3 },
      ] },
      { id: 'twoWeeks', text: '¿Intentará dejar de fumar en las próximas dos semanas?', control: 'slider', options: likelihood },
      { id: 'sixMonths', text: '¿Cree que dentro de 6 meses no fumará?', control: 'slider', options: likelihood },
    ],
  },
}
