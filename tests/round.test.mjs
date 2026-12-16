import assert from 'node:assert/strict'
import test from 'node:test'
import { createCity } from '../server/city.ts'
import { overlap } from '../src/core/city/collision.ts'
import { createRound } from '../src/core/city/round.ts'

test('First to 20 stays winner through departure, impact includes late arrivals and reset scatters survivors', () => {
  const round = createRound()
  const city = createCity(11, round)
  city.join('winner')
  city.join('other')
  for (let i = 0; i < 19; i += 1) {
    round.kill(1, 0)
    round.kill(2, 0)
  }
  assert.equal(round.finale, undefined)
  for (let tick = 1; tick <= 16; tick += 1) {
    if (tick % 4 === 0) {
      city.fire('winner', [50, 63])
    }
    city.advance()
  }
  round.kill(2, 16)
  assert.deepEqual(city.snapshot('other').finale, { winner: 1, impact: 216, restart: 416 })
  for (let i = 0; i < 199; i += 1) {
    city.advance()
  }
  assert.ok(city.snapshot('winner').hp)
  city.advance()
  assert.equal(city.snapshot('winner').hp, 0)
  city.leave('winner')
  city.join('late')
  for (const name of ['other', 'late']) {
    const view = city.snapshot(name)
    assert.equal(view.hp, 0)
    assert.equal(view.respawnTick, 416)
    assert.equal(view.finale.winner, 1)
  }
  for (let i = 0; i < 199; i += 1) {
    city.advance()
  }
  assert.equal(city.snapshot('late').hp, 0)
  city.advance()
  const a = city.snapshot('late')
  const b = city.snapshot('other')
  assert.equal(a.hp, 100)
  assert.equal(b.hp, 100)
  assert.equal(b.kills, 0)
  assert.equal(a.finale, undefined)
  assert.deepEqual(a.scores, [
    [2, 0],
    [3, 0],
  ])
  assert.ok(!overlap(a.feet, b.feet))
})
