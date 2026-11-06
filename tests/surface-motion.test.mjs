import { test } from 'node:test'
import assert from 'node:assert/strict'
import { originTransform, surfaceMotion } from '../src/utils/surfaceMotion.js'

test('geometría de ventana: origen centrado en el botón medido y escala uniforme', () => {
  const button = { left: 30, top: 600, width: 100, height: 50 }
  const modal = { left: 10, top: 100, width: 300, height: 500 }
  assert.equal(originTransform(button, modal), 'translate(-80px, 275px) scale(0.1)')
  assert.equal(originTransform({ ...button, left: 130 }, modal), 'translate(20px, 275px) scale(0.1)')
})

test('sin un origen válido la ventana usa el centro, sin inventar una posición', () => {
  const modal = { left: 10, top: 100, width: 300, height: 500 }
  assert.equal(originTransform(null, modal), 'translate(0px, 0px) scale(0.94)')
  assert.equal(originTransform({ width: 0, height: 40 }, modal), 'translate(0px, 0px) scale(0.94)')
  assert.ok(surfaceMotion.enterOvershoot <= 1.05)
  assert.equal(surfaceMotion.opening, 400)
  assert.equal(surfaceMotion.closing, 300)
})
