import assert from 'node:assert/strict'
import test from 'node:test'
import { color, createWheel, firstInside, inside, pays, pockets, spinMs } from '../../core/city/roulette.ts'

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
  for (const invalid of [[[firstInside + inside.length, 5]], [[42, -10]], [[17, 101]], [[1, 0.5]], ['red']]) {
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
  w.advance(29_999)
  assert.equal(w.view(1, 29_999).result, -1)
  w.advance(30_000)
  w.disconnect(3, 30_001)
  w.command(5, 'join', 30_002)
  w.command(5, { round: 1, ticket: [[32, 100]] }, 30_003)
  assert.equal(w.view(5, 35_000).balance, 100)
  assert.equal(w.view(1, 35_000).balance, 110)
  assert.equal(w.view(2, 35_000).balance, 75)
  assert.deepEqual(w.view(1, 35_000).guests, w.view(2, 35_000).guests)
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

test('all 60 splits and 23 corners cover only adjacent numbers with the correct return', () => {
  const expected = [
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 1, 2, 3],
  ]
  for (let col = 0; col < 12; col += 1) {
    const n = 3 * col + 1
    expected.push([n, n + 1], [n + 1, n + 2])
    if (col < 11) {
      expected.push([n, n + 3], [n + 1, n + 4], [n + 2, n + 5])
      expected.push([n, n + 1, n + 3, n + 4], [n + 1, n + 2, n + 4, n + 5])
    }
  }
  assert.equal(inside.length, 83)
  assert.deepEqual(new Set(inside.map(String)), new Set(expected.map(String)))
  for (const [index, numbers] of inside.entries()) {
    const payout = numbers.length === 2 ? 18 : 9
    for (const n of pockets) {
      assert.equal(pays(firstInside + index, n), numbers.includes(n) ? payout : 0)
    }
  }
})

test('the second arrival starts a shared clock, including repeated rounds without a ready player', () => {
  const w = createWheel(() => 0)
  w.command(1, 'join', 0)
  assert.equal(w.view(1, 2000).remaining, 0)
  w.command(2, 'join', 2000)
  w.command(3, 'join', 9000)
  assert.equal(w.view(3, 9000).remaining, 23_000)
  w.advance(31_999)
  assert.equal(w.view(2, 31_999).result, -1)
  w.advance(32_000)
  assert.equal(w.view(1, 32_000).spinning, true)
  w.advance(40_800)
  assert.deepEqual(w.view(1, 40_800).history, [0])
  w.advance(61_999)
  assert.equal(w.view(1, 61_999).remaining, 1)
  w.advance(62_000)
  assert.equal(w.view(2, 62_000).spinning, true)
  assert.equal(w.view(2, 62_000).balance, 100)
})

test('chips reserve once, undo refunds, and unready splits and corners play at zero', () => {
  const w = createWheel(() => 0)
  w.command(1, 'join', 0)
  w.command(2, 'join', 0)
  const ticket = [
    [firstInside, 5],
    [firstInside + 3, 10],
  ]
  const draft = { round: 1, ticket, ready: false }
  w.command(1, draft, 50)
  w.command(1, draft, 100)
  assert.deepEqual(w.view(2, 200).guests[0].ticket, ticket)
  assert.equal(w.view(1, 200).balance, 85)
  w.command(1, { ...draft, ticket: [] }, 300)
  assert.equal(w.view(1, 300).balance, 100)
  w.command(1, draft, 400)
  w.command(2, { round: 1, ticket: [[0, 100]], ready: false }, 500)
  w.command(2, 'refill', 600)
  assert.equal(w.view(2, 600).balance, 0)
  w.command(1, { ...draft, ticket: [[1, 101]] }, 700)
  w.advance(30_000)
  assert.equal(w.view(1, 30_000).balance, 85)
  assert.equal(w.view(1, 30_000 + spinMs).balance, 265)
  assert.equal(w.view(2, 30_000 + spinMs).balance, 3600)
  w.advance(38_800)
  w.command(1, draft, 38_900)
  assert.equal(w.view(1, 38_900).balance, 265)
})

test('ready locks a player, sitting out counts, and the final ready spins once', () => {
  let draws = 0
  const w = createWheel(() => {
    draws += 1
    return draws
  })
  for (const i of [1, 2, 3]) {
    w.command(i, 'join', 0)
  }
  const bet = { round: 1, ticket: [[1, 10]], ready: true }
  w.command(1, bet, 50)
  w.command(1, { ...bet, ticket: [], ready: false }, 100)
  w.command(2, { ...bet, ticket: [] }, 150)
  assert.equal(w.view(2, 200).guests[0].ready, true)
  assert.equal(w.view(1, 200).balance, 90)
  assert.equal(draws, 0)
  w.command(3, bet, 250)
  w.command(3, bet, 300)
  assert.equal(draws, 1)
  assert.equal(w.view(1, 5100).balance, 450)
  assert.equal(w.view(2, 5100).balance, 100)
  w.advance(9050)
  assert.ok(w.view(3, 9050).guests.every((g) => !(g.ready || g.ticket.length)))
})

test('leaving drops to manual solo play unless the remaining player already requested a spin', () => {
  const w = createWheel(() => 1)
  for (const id of [1, 2]) {
    w.command(id, 'join', 0)
  }
  const bet = { round: 1, ticket: [[1, 10]], ready: false }
  w.command(1, bet, 1)
  w.disconnect(2, 10)
  w.advance(31_000)
  assert.equal(w.view(1, 31_000).remaining, 0)
  assert.equal(w.view(1, 31_000).result, -1)
  w.command(3, 'join', 32_000)
  assert.equal(w.view(3, 32_000).remaining, 30_000)
  w.command(1, { ...bet, ready: true }, 33_000)
  w.leave(3, 33_100)
  assert.equal(w.view(1, 33_100).spinning, true)
})
