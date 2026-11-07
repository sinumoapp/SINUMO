export const emotions = [
  { id: 'calm', label: 'Tranquilo/a', color: '#C9EAE5', icon: 'smile' },
  { id: 'stressed', label: 'Estresado/a', color: '#F9DBD6', icon: 'zap' },
  { id: 'anxious', label: 'Ansioso/a', color: '#F5E5B9', icon: 'wind' },
  { id: 'sad', label: 'Triste', color: '#D9E5F8', icon: 'cloud-rain' },
  { id: 'happy', label: 'Feliz', color: '#FCE9B9', icon: 'sun' },
  { id: 'bored', label: 'Aburrido/a', color: '#E8E0F6', icon: 'clock' },
  { id: 'other', label: 'Otra emoción', color: '#EEE5FB', icon: 'circle-ellipsis' },
  { id: 'unknown', label: 'No lo sé', color: '#E9E7EF', icon: 'help-circle' },
]
export const getEmotion = id => emotions.find(emotion => emotion.id === id)
