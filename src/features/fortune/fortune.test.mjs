import assert from 'node:assert/strict'
import test from 'node:test'
import { createFortune, stake, wedges } from '../../core/city/fortune.ts'

function game(count = 1) {
  let now = 0
  const queue = []
  const show = createFortune(() => queue.shift() ?? 0)
  const send = (id, cmd) => show.command(id, cmd, now)
  const view = (id = 1) => show.view(id, now)
  const act = (id, move, round = view().round) => send(id, { move, round })
  const bet = (id, spot, chip = 5) => act(id, { spot, chip })
  function draw(spot, ...rest) {
    queue.push((wedges.indexOf(spot) + 0.5) / 54, ...rest)
  }
  function next(ms = view().remaining) {
    now += ms
    show.advance(now)
    return view()
  }
  for (let id = 1; id <= count; id += 1) {
    send(id, 'join')
  }
  return { act, bet, draw, next, send, view }
}
test('54 stops with nine bonus segments and a separate wallet per player', () => {
  assert.equal(wedges.length, 54)
  assert.equal(wedges.filter((x) => x >= 4).length, 9)
  const { view, send, act, bet, draw, next } = game(3)
  send(4, 'join')
  assert.deepEqual(
    view().seats.map((s) => s.id),
    [1, 2, 3]
  )
  assert.equal(view().remaining, 15_000)
  bet(1, 0, 10)
  bet(2, 1)
  act(1, 'ready')
  act(1, 'clear')
  act(2, 'ready')
  assert.equal(view().phase, 'betting')
  draw(0, 0, 0.5)
  act(3, 'ready')
  assert.equal(view().phase, 'spinning')
  assert.equal(view().balance, 90)
  assert.equal(view(2).balance, 95)
  assert.equal(view(3).balance, 100)
  bet(3, 0)
  const result = next()
  assert.equal(result.phase, 'result')
  assert.equal(result.boost, 2)
  assert.equal(result.balance, 120)
  assert.equal(view(2).balance, 95)
  assert.deepEqual(
    result.seats.map((s) => s.net),
    [20, -5, 0]
  )
  assert.deepEqual(next().history, [0])
  act(1, { spot: 1, chip: 5 }, result.round)
  assert.equal(stake(view().seats[0].bets), 0)
})
test('solo remains manual, NPCs wager, malformed and oversize bets cannot spend credits', () => {
  const { view, act, bet, draw, next } = game()
  assert.equal(view().remaining, 0)
  assert.ok(
    view()
      .seats.slice(1)
      .every((s) => s.id < 0 && stake(s.bets) > 0)
  )
  for (const move of [
    null,
    [],
    { spot: '1', chip: 5 },
    { spot: 8, chip: 1 },
    { spot: 1, chip: -1 },
    { spot: 1, chip: 99 },
  ]) {
    act(1, move)
  }
  assert.equal(stake(view().seats[0].bets), 0)
  bet(1, 0)
  bet(1, 2)
  act(1, 'undo')
  assert.equal(stake(view().seats[0].bets), 5)
  act(1, 'clear')
  for (let i = 0; i < 5; i += 1) {
    bet(1, 3, 25)
  }
  assert.equal(stake(view().seats[0].bets), 100)
  draw(2)
  act(1, 'ready')
  assert.equal(next().balance, 0)
  next()
  act(1, 'refill')
  assert.equal(view().balance, 100)
})
test('shared timer locks open bets, blocks late wagers and settles after a player leaves', () => {
  const { view, act, bet, draw, next, send } = game(2)
  draw(1)
  bet(1, 1)
  assert.equal(next().phase, 'spinning')
  send(3, 'join')
  bet(3, 1)
  send(1, 'leave')
  assert.equal(next().phase, 'result')
  assert.equal(view(1).balance, 110)
  assert.equal(view(3).balance, 100)
  next()
  send(2, 'leave')
  assert.equal(view().remaining, 0)
  act(3, 'ready')
  assert.equal(view().phase, 'betting')
  assert.ok(next(91_000).seats.every((s) => s.id < 0))
})
test('Tit Toss pays the visible coin and Ball Drop uses the final pocket of its eight bounces', () => {
  for (const [spot, price] of [
    [4, 10],
    [5, 8],
  ]) {
    const { bet, act, draw, next } = game()
    draw(spot, 0, 0, 0, 0, 0.9, 0.9, 0.9, 0.9)
    bet(1, spot)
    act(1, 'ready')
    const bonus = next()
    assert.equal(bonus.phase, 'bonus')
    assert.equal(bonus.prizes[bonus.path.at(-1)], price)
    assert.equal(next().balance, 100 + price * 5)
  }
})
test('Booty Call conceals prizes, locks individual picks and excludes spectators', () => {
  const { bet, act, draw, next, view } = game(3)
  draw(6, 0, 0, 0, 0.99)
  bet(1, 6)
  bet(2, 6)
  assert.equal(next().phase, 'spinning')
  assert.equal(next().phase, 'pick')
  act(3, { pick: 4 })
  act(1, { pick: 12 })
  assert.equal(view().seats[0].pick, -1)
  act(1, { pick: 1 })
  act(1, { pick: 2 })
  assert.deepEqual(view().prizes, [])
  act(2, { pick: 0 })
  assert.deepEqual(
    view().seats.map((s) => s.pick),
    [1, 0, -1]
  )
  assert.deepEqual(
    next().seats.map((s) => s.net),
    [300, 25, 0]
  )
})
test('Hell Ride chooses a crown at timeout and multiplies only the profit', () => {
  const { bet, act, draw, next } = game()
  draw(7, 0.99, 0, 0, 0)
  bet(1, 7)
  act(1, 'ready')
  assert.equal(next().phase, 'pick')
  const bonus = next()
  assert.equal(bonus.seats[0].pick, 0)
  assert.deepEqual(bonus.path, [0, 4, 8])
  assert.equal(next().balance, 250)
})
