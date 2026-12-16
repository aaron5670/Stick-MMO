import assert from 'node:assert/strict'
import test from 'node:test'
import { crownDirection } from './direction.ts'

const bounds = { left: 0, right: 180, top: 0, bottom: 360 }

test('The arrow follows the edge the leader cleared and hides on re-entry or rotation', () => {
  const view = { id: 1, nearby: new Map() }
  function at(x, y, viewport = bounds) {
    view.nearby.set(2, [2, x, y, false])
    return crownDirection(2, view, viewport)
  }
  assert.equal(at(-10, 310), 'west')
  assert.equal(at(190, 80), 'east')
  assert.equal(at(190, 80, { ...bounds, right: 360, bottom: 180 }), undefined)
  assert.equal(at(90, -1), 'north')
  assert.equal(at(90, 400), 'south')
  assert.equal(at(90, 390), undefined)
  assert.equal(at(-7, 210), undefined)
  assert.equal(at(260, 400), 'east')
})

test('Ignore a delayed bearing after a change of leader or a reset', () => {
  const view = { id: 1, nearby: new Map(), distantLeader: [2, 'west'] }
  assert.equal(crownDirection(2, view, bounds), 'west')
  assert.equal(crownDirection(1, view, bounds), undefined)
  assert.equal(crownDirection(3, view, bounds), undefined)
  assert.equal(crownDirection(undefined, view, bounds), undefined)
})
