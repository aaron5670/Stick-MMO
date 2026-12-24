import assert from 'node:assert/strict'
import test from 'node:test'
import { createTravel } from '../../../core/city/travel.ts'
import { circuit } from './circuit.ts'

test('All three traffic circuits stay on open streets and close smoothly at constant speed', () => {
  const { nav } = createTravel()
  for (const path of [
    circuit(150, 645, 1410, 1020),
    circuit(2686, 645, 3946, 1020),
    circuit(158, 1700, 1410, 2040),
  ]) {
    let previous = path(0)
    const step = path(0.001).x - previous.x
    for (let i = 1; i <= 1000; i += 1) {
      const next = path(i / 1000)
      assert.ok(nav.open([next.x, next.y]), JSON.stringify(next))
      assert.ok(Math.abs(Math.hypot(next.x - previous.x, next.y - previous.y) - step) < 0.01)
      previous = next
    }
    assert.deepEqual(previous, path(0))
  }
})
