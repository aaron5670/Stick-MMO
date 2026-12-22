import assert from 'node:assert/strict'
import test from 'node:test'
import { color, createWheel, pays, pockets, spinMs } from '../../core/city/roulette.ts'

test('European zero, wheel order and all 46 wagers return 36 stakes over a full revolution', () => {
  assert.equal(new Set(pockets).size, 37)
  assert.equal(color(32), 'red')
  assert.equal(color(17), 'black')
  for (let spot = 0; spot < 46; spot += 1) {
    assert.equal(pays(spot, 0), spot === 0 ? 36 : 0)
    assert.equal(
      pockets.reduce((sum, n) => sum + pays(spot, n), 0),
      36
    )
  }
})
test('solo locks instantly, mixed ticket pays once and stale tickets cannot replay', () => {
  const w = createWheel(() => 17)
  const ticket = {
    round: 1,
    ticket: [
      [17, 1],
      [38, 5],
      [43, 10],
      [42, 1],
    ],
  }
  w.command(1, 'join', 0)
  for (const invalid of [[[46, 5]], [[42, -10]], [[17, 101]], [[1, 0.5]], ['red']]) {
    w.command(1, { round: 1, ticket: invalid }, 0)
  }
  assert.equal(w.view(1, 0).balance, 100)
  w.command(1, ticket, 0)
  assert.equal(w.view(1, 0).balance, 83)
  assert.equal(w.view(1, 0).spinning, true)
  w.command(1, ticket, 1)
  assert.equal(w.view(1, spinMs).balance, 154)
  w.advance(9000)
  w.command(1, ticket, 9001)
  assert.equal(w.view(1, 9001).balance, 154)
  assert.deepEqual(w.view(1, 9001).history, [17])
})
test('four chairs share a timed spin, a late arrival cannot bet and a disconnect releases the chair', () => {
  const w = createWheel(() => 32)
  for (let i = 1; i <= 5; i += 1) {
    w.command(i, 'join', 0)
  }
  assert.equal(w.seated(5), undefined)
  w.command(1, { round: 1, ticket: [[42, 10]] }, 0)
  w.command(2, { round: 1, ticket: [[43, 25]] }, 200)
  w.advance(14_999)
  assert.equal(w.view(1, 14_999).result, -1)
  w.advance(15_000)
  w.disconnect(3, 15_001)
  w.command(5, 'join', 15_002)
  w.command(5, { round: 1, ticket: [[32, 100]] }, 15_003)
  assert.equal(w.view(5, 20_000).balance, 100)
  assert.equal(w.view(1, 20_000).balance, 110)
  assert.equal(w.view(2, 20_000).balance, 75)
  assert.deepEqual(w.view(1, 20_000).guests, w.view(2, 20_000).guests)
})
test('release refunds pending bets, never a spinning bet', () => {
  const w = createWheel(() => 0)
  w.command(1, 'join', 0)
  w.command(2, 'join', 0)
  const ticket = { round: 1, ticket: [[42, 100]] }
  w.command(1, ticket, 0)
  w.leave(1, 1)
  assert.equal(w.view(1, 1).balance, 100)
  w.leave(2, 2)
  w.command(1, 'join', 3)
  w.command(1, ticket, 3)
  w.leave(1, 4)
  assert.equal(w.view(1, 4).balance, 0)
})
