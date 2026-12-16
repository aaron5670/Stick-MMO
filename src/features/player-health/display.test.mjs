import assert from 'node:assert/strict'
import test from 'node:test'
import { healthDisplay } from './display.ts'

test('Offline and older rooms start full. Repeated frames never replay damage.', () => {
  const update = healthDisplay()
  assert.deepEqual(update(), { hp: 100, seconds: 0, loss: 0 })
  const view = { id: 1, tick: 20 }
  assert.equal(update(view).hp, 100)
  assert.equal(update({ ...view, hp: 90 }).loss, 10)
  assert.equal(update({ ...view, hp: 90 }), undefined)
  assert.equal(update({ ...view, hp: 60 }).loss, 30)
  assert.equal(update({ ...view, id: 2, hp: 50 }).loss, 0)
  assert.equal(update().hp, 100)
})

test('Only the authoritative clock changes the countdown. Respawn cancels it.', () => {
  const update = healthDisplay()
  update({ id: 1, hp: 10, tick: 1 })
  const down = { id: 1, hp: 0, respawnTick: 62 }
  assert.deepEqual(update({ ...down, tick: 2 }), { hp: 0, loss: 10, seconds: 3 })
  assert.equal(update({ ...down, tick: 21.9 }), undefined)
  assert.deepEqual(update({ ...down, tick: 22 }), { hp: 0, loss: 0, seconds: 2 })
  assert.equal(update({ ...down, tick: 61 }).seconds, 1)
  assert.deepEqual(update({ id: 1, hp: 100, tick: 62 }), { hp: 100, loss: 0, seconds: 0 })
})
