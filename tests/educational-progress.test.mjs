import test from 'node:test'
import assert from 'node:assert/strict'
import { educationalProgress } from '../src/state/educationalProgress.js'
import { learningPath } from '../src/data/modules.js'

test('Home target and every map status follow the same ordered catalog', () => {
  for (let count = 0; count <= learningPath.length; count++) {
    const rows = learningPath.slice(0, count).map(({ id, version }) => ({ id, version }))
    const real = educationalProgress(rows)
    const simulated = educationalProgress([], { enabled: true, completed: rows.map(row => row.id) })
    const expected = learningPath.slice(count).find(node => node.kind === 'module') ?? null
    assert.equal(real.target, expected)
    assert.equal(simulated.target, expected)
    assert.equal(real.simulated, false)
    assert.equal(simulated.simulated, true)
    for (const [index, node] of learningPath.entries()) {
      const status = index < count ? 'completed' : index === count ? 'available' : 'locked'
      assert.equal(real.statusFor(node), status)
      assert.equal(simulated.statusFor(node), status)
    }
    assert.equal(real.targetStatus, expected ? real.statusFor(expected) : 'completed')
  }
})

test('versions, unknown rows and disabled simulation cannot unlock content', () => {
  const real = educationalProgress([{ id: 'medical', version: 0 }, { id: 'unknown', version: 1 }], { enabled: false, completed: learningPath.map(node => node.id) })
  assert.equal(real.target.id, 'medical')
  assert.equal(real.targetStatus, 'available')
  assert.equal(real.statusFor(learningPath[3]), 'locked')
  const gaps = educationalProgress([{ id: 'psychological', version: 1 }])
  assert.equal(gaps.statusFor(learningPath[0]), 'available')
  assert.equal(gaps.statusFor(learningPath[1]), 'locked')
})
