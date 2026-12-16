import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { roomScores } from '../server/scores.ts'

test('The leader transfers all five points, zero adds nothing and defenders reset points', () => {
  const scores = roomScores()
  scores.join(1)
  scores.join(2)
  scores.npcKill(2)
  for (let i = 0; i < 5; i += 1) {
    scores.npcKill(1)
  }
  scores.settle(new Map([[1, 2]]))
  scores.settle(new Map([[1, 2]]))
  assert.deepEqual(scores.snapshot(), [
    [1, 0],
    [2, 6],
  ])
  scores.settle(new Map([[2, -7]]))
  assert.deepEqual(scores.snapshot(), [
    [1, 0],
    [2, 0],
  ])
  scores.npcKill(1)
  scores.npcKill(2)
  scores.settle(
    new Map([
      [2, 1],
      [1, 2],
    ])
  )
  assert.deepEqual(scores.snapshot(), [
    [1, 0],
    [2, 0],
  ])
})

test('Room publishes the NPC point once, transfers it on defeat and removes departed sessions', () => {
  const city = createCity()
  city.join('a')
  city.join('b')
  assert.deepEqual(city.snapshot('b').scores, [
    [1, 0],
    [2, 0],
  ])
  for (let tick = 1; tick <= 16; tick += 1) {
    if (tick % 4 === 0) {
      city.fire('a', [50, 63])
    }
    city.advance()
    if (tick < 16) {
      assert.equal(city.snapshot('b').scores, undefined)
    }
  }
  assert.deepEqual(city.snapshot('b').scores, [
    [1, 1],
    [2, 0],
  ])
  for (let i = 0; i < 10; i += 1) {
    city.fire('b', [-100, 0])
    city.advance()
    city.advance()
  }
  assert.deepEqual(city.snapshot('b').scores, [
    [1, 0],
    [2, 1],
  ])
  city.leave('b')
  assert.deepEqual(city.snapshot('a').scores, [[1, 0]])
  city.join('b')
  assert.deepEqual(city.snapshot('b').scores, [
    [1, 0],
    [3, 0],
  ])
})

test('Across the bridge the room sends only the leader ID and bearing until leave', () => {
  const city = createCity()
  city.join('a')
  city.join('b')
  assert.equal(city.snapshot('b').distantLeader, undefined)
  for (let tick = 1; tick <= 16; tick += 1) {
    if (tick % 4 === 0) {
      city.fire('a', [50, 63])
    }
    city.advance()
  }
  assert.equal(city.snapshot('b').distantLeader, undefined)
  city.input('a', {
    seq: 1,
    path: [
      [608, 645],
      [1035, 645],
    ],
    ride: false,
  })
  for (let tick = 0; tick < 100; tick += 1) {
    city.advance()
  }
  const far = city.snapshot('b')
  assert.deepEqual(far.removed, [1])
  assert.deepEqual(far.distantLeader, [1, 'east'])
  assert.equal(city.snapshot('a').distantLeader, undefined)
  city.leave('a')
  assert.equal(city.snapshot('b').distantLeader, undefined)
})
