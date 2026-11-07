import test from 'node:test'
import assert from 'node:assert/strict'
import { createAudioPreferences } from '../src/services/appAudio.js'
import { defaultPreferences } from '../src/state/preferences.js'

test('audio propio: silencio, volumen, registro y retiro no crean reproducción automática', async () => {
  const audio = createAudioPreferences()
  let plays=0, pauses=0
  const player = { play:async()=>{plays++}, pause:()=>{pauses++} }
  const remove = audio.register(player)
  assert.equal(player.muted,true);assert.equal(plays,0);assert.equal(pauses,1)
  assert.equal(await audio.play(player),false)
  audio.configure({...defaultPreferences,soundEnabled:true,volume:35})
  assert.equal(player.volume,.35);assert.equal(player.muted,false);assert.equal(plays,0)
  assert.equal(await audio.play(player),true);assert.equal(plays,1)
  audio.configure({...defaultPreferences,soundEnabled:false,volume:90})
  assert.equal(player.muted,true);assert.equal(player.volume,.9)
  remove();audio.configure({...defaultPreferences,soundEnabled:true,volume:10})
  assert.equal(player.volume,.9)
})

test('volumen cero y restricciones de reproducción se manejan sin errores no capturados', async () => {
  const audio=createAudioPreferences(),player={pause(){},play(){throw new Error('Playback bloqueado')}}
  audio.configure({...defaultPreferences,soundEnabled:true,volume:0})
  assert.equal(await audio.play(player),false)
  audio.configure({...defaultPreferences,soundEnabled:true,volume:100})
  assert.equal(await audio.play(player),false)
})
