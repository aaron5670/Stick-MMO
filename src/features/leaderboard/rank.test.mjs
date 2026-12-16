import assert from 'node:assert/strict'
import test from 'node:test'
import { standings } from './rank.ts'

test('Equal scores share a rank and retain player number order', () => {
  assert.deepEqual(
    standings([
      [1, 0],
      [3, 5],
      [2, 5],
    ]),
    [
      { id: 2, points: 5, rank: 1 },
      { id: 3, points: 5, rank: 1 },
      { id: 1, points: 0, rank: 3 },
    ]
  )
})
