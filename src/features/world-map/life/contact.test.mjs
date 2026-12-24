import assert from 'node:assert/strict'
import test from 'node:test'
import { ballMotion, proximity } from './contact.ts'

test('The rigged ball hops one pocket, then rolls on without retriggering under a stationary player', () => {
  const sample = ballMotion()
  for (const point of [
    [2018, 1510],
    [2018, 1266],
  ]) {
    const outside = ballMotion()
    const rest = outside(0, point)
    const frame = outside(0.9, point)
    assert.equal(frame.magnet, false)
    assert.equal(frame.height, rest.height)
  }
  const frames = Array.from({ length: 61 }, (_, i) => sample(i / 20, [2018, 1605]))
  assert.ok(frames[18].height > 12 && frames[18].magnet)
  assert.ok(Math.abs(frames[30].angle - (2 * Math.PI) / 37) < 0.01)
  assert.ok(frames[60].angle > 2 && !frames[60].magnet)
})
test('Approaches are independent and reset on departure and clock replacement', () => {
  const age = proximity()
  assert.equal(age('motel', true, 6), 0)
  assert.equal(age('pool', true, 8), 0)
  assert.equal(age('motel', true, 8), 2)
  assert.equal(age('motel', false, 8), -1)
  assert.equal(age('motel', true, 9), 0)
  assert.equal(age('pool', true, 2), 0)
})
