import { normalizeTrustedContact } from './trustedContact.js'
import { getAvatar } from '../data/avatars.js'

export const genderOptions = [['hombre', 'Hombre'], ['mujer', 'Mujer'], ['otro', 'Otro / Prefiero no indicarlo']]
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('es', { granularity: 'grapheme' }) : null

export function nicknameCharacters(value) {
  if (typeof value !== 'string') return []
  return segmenter ? Array.from(segmenter.segment(value), part => part.segment) : Array.from(value)
}

export function limitNickname(value) {
  return nicknameCharacters(value).slice(0, 30).join('')
}

export function normalizeProfile(profile = {}) {
  return {
    trustedContact: normalizeTrustedContact(profile.trustedContact),
    avatarId: getAvatar(profile.avatarId)?.id ?? null,
    nickname: limitNickname(typeof profile.nickname === 'string' ? profile.nickname.trim() : ''),
    gender: genderOptions.some(([key]) => key === profile.gender) ? profile.gender : null,
  }
}

export function welcomeTitle(gender) {
  if (gender === 'hombre') return '¡Bienvenido a SINUMO!'
  if (gender === 'mujer') return '¡Bienvenida a SINUMO!'
  return '¡Qué bueno tenerte en SINUMO!'
}

export function journeyGreeting(nickname) {
  const name = normalizeProfile({ nickname }).nickname
  return name ? `${name}, ¡empecemos tu recorrido!` : '¡Empecemos tu recorrido!'
}

export function spaceGreeting(profile) {
  const { nickname, gender } = normalizeProfile(profile)
  if (gender === 'hombre') return nickname ? `¡Bienvenido, ${nickname}!` : '¡Bienvenido!'
  if (gender === 'mujer') return nickname ? `¡Bienvenida, ${nickname}!` : '¡Bienvenida!'
  return nickname ? `¡Hola, ${nickname}!` : '¡Qué bueno tenerte aquí!'
}
