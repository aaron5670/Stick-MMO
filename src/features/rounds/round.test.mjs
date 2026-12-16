import assert from 'node:assert/strict'
import test from 'node:test'
import { createRound } from '../../core/city/round.ts'

test('NPC attackers never win and a new round can crown a different winner', () => {
  const round = createRound()
  for (const id of [0, 2]) {
    for (let i = 0; i < 20; i += 1) {
      round.kill(-1, i)
      round.kill(id, i)
    }
    assert.equal(round.finale.winner, id)
    assert.equal(round.count(-1), 0)
    round.reset()
    assert.equal(round.count(id), 0)
    assert.equal(round.finale, undefined)
  }
})
