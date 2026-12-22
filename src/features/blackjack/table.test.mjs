import assert from 'node:assert/strict'
import test from 'node:test'
import { createBlackjack, total } from '../../core/city/blackjack.ts'
import { nextPlayer, seatState } from './turns.ts'

function game(cards, players = [1]) {
  const feet = [560, 855]
  const table = createBlackjack(() => cards.toReversed())
  let now = 0
  const view = (id = 1) => table.view(id, feet, now)
  function send(play, id = 1, from = view(id)) {
    table.command(id, feet, { play, round: from.round, step: from.step }, now)
  }
  function wait(ms) {
    now += ms
    table.advance(now)
  }
  for (const id of players) {
    send('join', id)
  }
  return { view, send, wait, disconnect: (id) => table.disconnect(id, now) }
}

test('multiple aces soften independently and faces count ten', () => {
  assert.equal(total([0, 13, 26, 7]), 21)
  assert.equal(total([0, 13, 26, 7, 10]), 21)
  assert.equal(total([11, 12]), 20)
})

for (const [name, cards, net] of [
  ['blackjack pays 3:2', [0, 9, 12, 6], 15],
  ['two naturals push', [0, 13, 9, 12], 0],
  ['dealer peeks before player decisions', [9, 0, 8, 11], -10],
  ['soft 17 stands', [12, 0, 6, 5], 0],
]) {
  test(name, () => {
    const { view, send, wait } = game(cards)
    send(10)
    assert.equal(view().phase, 'deal')
    assert.deepEqual(view().dealer, [cards[1], -1])
    wait(1500)
    if (view().phase === 'play') {
      send('stand')
    }
    assert.equal(view().phase, 'dealer')
    wait(900)
    assert.equal(view().balance, 100 + net)
    wait(5000)
    assert.equal(view().phase, 'bets')
    assert.equal(view().balance, 100 + net)
  })
}

test('same deal, distinct bets, active seat only, late join waits and stale input cannot draw twice', () => {
  const { view, send, wait } = game([2, 9, 5, 4, 8, 7, 1, 11], [1, 2])
  send(-10)
  send(3)
  send(10)
  send(50)
  assert.equal(view().balance, 90)
  assert.equal(view().phase, 'bets')
  send(20, 2)
  send('join', 3)
  send('join', 4)
  send(50, 3)
  assert.deepEqual(
    view().seats.map((s) => s.chair),
    [0, 1, 2]
  )
  assert.deepEqual(view(2).seats, view().seats)
  assert.deepEqual(view().seats[2].hands, [])
  assert.equal(view(3).balance, 100)
  wait(1800)
  const before = view()
  assert.equal(before.turn, 2)
  send('stand')
  assert.deepEqual(view(), before)
  send('hit', 2)
  send('hit', 2, before)
  send('double', 2)
  assert.deepEqual(view().seats[0].hands[0].cards, [2, 4, 1])
  assert.equal(view(2).balance, 80)
  wait(15_000)
  assert.equal(view().turn, 1)
  assert.deepEqual(view().dealer, [5, -1])
  send('stand')
  assert.deepEqual(view().dealer, [5, 7])
  wait(900)
  wait(900)
  assert.equal(view().balance, 110)
  assert.equal(view(2).balance, 120)
  wait(4100)
  send(20, 2, before)
  assert.equal(view(2).balance, 120)
})

test('split hands act in sequence, double draws one, bust loses even if dealer busts', () => {
  const { view, send, wait } = game([7, 9, 20, 5, 2, 8, 10, 12, 11])
  send(20)
  wait(1300)
  send('split')
  assert.equal(view().balance, 60)
  send('double')
  assert.equal(view().turn, 1)
  send('hit')
  wait(900)
  wait(900)
  assert.deepEqual(
    view().seats[0].hands.map((h) => h.net),
    [40, -20]
  )
  assert.equal(view().balance, 120)
})

test('split aces draw once and 21 after a split pays even money', () => {
  const { view, send, wait } = game([0, 9, 13, 7, 10, 1])
  send(10)
  wait(1300)
  send('split')
  assert.equal(view().phase, 'dealer')
  wait(900)
  assert.deepEqual(
    view().seats[0].hands.map((h) => h.net),
    [10, -10]
  )
})

test('pending bets refund on exit, disconnect passes the turn and empty seats expire', () => {
  const { view, send, wait, disconnect } = game([5, 3, 7, 2, 8, 9], [1, 2, 3])
  send(50)
  send('leave')
  send('join')
  assert.equal(view().balance, 100)
  send(10)
  send(10, 2)
  wait(12_000)
  wait(1800)
  assert.equal(view().turn, 2)
  disconnect(2)
  assert.equal(view().turn, 1)
  send('leave')
  assert.equal(view().balance, 90)
  assert.equal(view().phase, 'bets')
  wait(90_000)
  assert.deepEqual(view().seats, [])
})

test('insufficient funds block doubling and a free refill is only available below minimum', () => {
  const { view, send, wait } = game([5, 9, 7, 8])
  send('refill')
  for (const bet of [50, 20, 20, 10]) {
    send(bet)
    wait(1400)
    if (bet === 10) {
      send('double')
      assert.equal(view().turn, 1)
    }
    send('stand')
    wait(1000)
    wait(4000)
  }
  assert.equal(view().balance, 0)
  send('refill')
  send('refill')
  assert.equal(view().balance, 100)
})

test('three losing rounds reach the censor bar, then the wardrobe resets', () => {
  const { view, send, wait } = game([5, 9, 7, 8])
  for (const layer of [1, 2, 3]) {
    send(10)
    wait(1300)
    send('stand')
    wait(900)
    assert.equal(view().seats[0].stripped, layer)
    assert.equal(view().houseStripped, 0)
    wait(4100)
  }
  assert.equal(view().seats[0].stripped, 0)
})

test('only a net house loss strips the dealer, even after a winner leaves', () => {
  const { view, send, wait } = game([9, 2, 8, 22, 6, 20], [1, 2])
  send(10)
  send(20, 2)
  wait(1800)
  send('stand', 2)
  send('stand')
  wait(900)
  assert.deepEqual(
    view().seats.map((s) => s.stripped),
    [0, 1]
  )
  assert.equal(view().houseStripped, 1)
  send('leave', 2)
  assert.equal(view().houseLost, true)
  wait(4100)
  assert.equal(view().houseLost, false)
})

test('balcony bankrolls survive switching games, only refill below minimum and clear on disconnect', () => {
  const games = createBlackjack(() => [8, 7, 9, 5])
  let time = 0
  function playAt(tier, feet, credit) {
    const view = () => games.view(1, feet, time)
    function send(play) {
      const { round, step } = view()
      games.command(1, feet, { tier, play, round, step }, time)
    }
    function wait(ms) {
      time += ms
      games.advance(time)
    }
    send('join')
    send('refill')
    assert.equal(view().balance, credit)
    for (const remaining of [credit / 2, 0]) {
      send(credit / 2)
      wait(1500)
      send('stand')
      wait(900)
      assert.equal(view().balance, remaining)
      wait(4100)
      send('leave')
      send('join')
      assert.equal(view().balance, remaining)
    }
    send('refill')
    send('refill')
    assert.equal(view().balance, credit)
    send(credit / 2)
    send('leave')
  }
  playAt(1, [1120, 75], 1000)
  playAt(2, [1283, 75], 10_000)
  assert.equal(games.view(1, [560, 855], time).balance, 100)
  assert.equal(games.view(1, [1120, 75], time).balance, 500)
  assert.equal(games.view(1, [1283, 75], time).balance, 5000)
  games.disconnect(1, time)
  assert.equal(games.view(1, [1120, 75], time).balance, 1000)
  assert.equal(games.view(1, [1283, 75], time).balance, 10_000)
})

test('each decision has 15 seconds, then the table stands and passes to the next player or dealer', () => {
  const { view, send, wait } = game([2, 9, 5, 4, 8, 7, 1], [1, 2])
  send(10)
  send(20, 2)
  wait(1600)
  assert.equal(view().turn, 2)
  assert.equal(view().seconds, 15)
  wait(14_999)
  assert.equal(view(2).seconds, 1)
  send('hit', 2)
  const hit = view()
  assert.equal(hit.seconds, 15)
  wait(14_999)
  send('hit', 1)
  send('split', 2)
  assert.equal(view().turn, 2)
  assert.equal(view().seconds, 1)
  wait(1)
  assert.equal(view().turn, 1)
  assert.equal(view().seconds, 15)
  assert.equal(view().seats[0].hands[0].autoStand, true)
  assert.deepEqual(view(2).seats, view().seats)
  send('hit', 2, hit)
  assert.deepEqual(view().seats[0].hands[0].cards, [2, 4, 1])
  wait(15_000)
  assert.equal(view().phase, 'dealer')
  assert.equal(view().seats[1].hands[0].autoStand, true)
  assert.deepEqual(view().dealer, [5, 7])
})

test('timing out one split hand leaves the other playable with a fresh clock', () => {
  const { view, send, wait } = game([7, 9, 20, 5, 2, 8])
  send(10)
  wait(1300)
  send('split')
  const before = view()
  wait(15_000)
  send('hit', 1, before)
  assert.equal(view().turn, 1)
  assert.equal(view().seconds, 15)
  const [first, second] = view().seats[0].hands
  assert.ok(first.done && first.autoStand)
  assert.equal(second.done, false)
  send('stand')
  assert.equal(view().phase, 'dealer')
  assert.equal(view().seats[0].hands[1].autoStand, undefined)
})

test('dealing starts as soon as the last uncommitted player leaves', () => {
  const { view, send, disconnect } = game([7, 9, 20, 5], [1, 2])
  send(10)
  assert.equal(view().seconds, 12)
  disconnect(2)
  assert.equal(view().phase, 'deal')
})

test('the queue skips blackjack and watchers and labels the next player on every screen', () => {
  const { view, send, wait } = game([2, 0, 3, 5, 4, 9, 8, 7], [1, 2, 3])
  send(10)
  send(20, 2)
  send(50, 3)
  wait(1900)
  const labels = (v) => v.seats.map((s) => seatState(v, s))
  assert.equal(view().turn, 2)
  assert.equal(nextPlayer(view(2)), 3)
  assert.deepEqual(labels(view()), ['PLAYING', 'BLACKJACK', 'UP NEXT'])
  send('leave')
  send('join', 4)
  assert.deepEqual(labels(view(4)), ['PLAYING', 'WATCHING', 'UP NEXT'])
  wait(15_000)
  assert.deepEqual(labels(view(3)), ['AUTO-STAND', 'WATCHING', 'PLAYING'])
  assert.equal(nextPlayer(view(3)), undefined)
})
