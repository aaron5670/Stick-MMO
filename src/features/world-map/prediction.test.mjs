import assert from 'node:assert/strict'
import test from 'node:test'
import { distance } from '../../core/city/navigation.ts'
import { spawn } from '../../core/city/rift-city.ts'
import { createTravel } from '../../core/city/travel.ts'
import { movementPrediction } from './prediction.ts'

const { nav } = createTravel()
const idle = [0, 0]
const right = [1, 0]
const start = { id: 1, tick: 1, ack: 0, feet: spawn, nearby: new Map() }

function player() {
  const prediction = movementPrediction(nav)
  assert.deepEqual(prediction.sample(start, 0, idle, 0), spawn)
  return prediction
}

for (const hz of [30, 60, 120]) {
  test(`Keyboard and analogue steering start on the first frame and run smoothly at ${hz} Hz`, () => {
    for (const axis of [right, [0.8, 0.6]]) {
      const prediction = player()
      let previous = spawn
      for (let frame = 1; frame <= hz; frame += 1) {
        const now = (frame * 1000) / hz
        // The first acknowledgement takes 100 ms. Held input refreshes every 200 ms.
        const ticks = Math.max(0, Math.floor(now / 50) - 1)
        const server = {
          ...start,
          tick: 1 + ticks,
          ack: Math.ceil(ticks / 4),
          feet: spawn.map((p, i) => p + axis[i] * ticks * 6.6),
        }
        const next = prediction.sample(server, now, axis, Math.ceil(now / 200))
        assert(Math.abs(distance(previous, next) - 132 / hz) < 0.001)
        previous = next
      }
    }
  })
}

test('Unacknowledged turns and stops replay in order and a coalesced acknowledgement retires them', () => {
  const prediction = player()
  prediction.sample(start, 50, right, 1)
  prediction.sample(start, 100, [0, 1], 2)
  const first = { ...start, tick: 2, ack: 1, feet: [606.6, 556] }
  const stopped = prediction.sample(first, 150, idle, 3)
  assert(distance(stopped, [606.6, 562.6]) < 0.001)
  const confirmed = { ...start, tick: 3, ack: 3, feet: [606.6, 556] }
  const correcting = prediction.sample(confirmed, 166, idle, 3)
  assert(correcting[1] < stopped[1] && correcting[1] > confirmed.feet[1])
  for (let now = 182; now < 600; now += 16) {
    prediction.sample(confirmed, now, idle, 3)
  }
  assert.deepEqual(prediction.sample(confirmed, 600, idle, 3), confirmed.feet)
})

test('A stalled stream bounds prediction and a new connection starts at its own position', () => {
  const prediction = player()
  for (let now = 10; now <= 1000; now += 10) {
    const feet = prediction.sample(start, now, right, Math.ceil(now / 200))
    assert(Math.abs(distance(spawn, feet) - Math.min(now, 250) * 0.132) < 0.001)
  }
  prediction.reset()
  const fresh = { ...start, feet: [680, 556] }
  assert.deepEqual(prediction.sample(fresh, 1010, idle, 0), fresh.feet)
})

test('A long backlog resumes at the confirmed feet even with the render timer still running', () => {
  const prediction = player()
  for (let now = 20; now <= 2000; now += 20) {
    prediction.sample(start, now, right, Math.ceil(now / 200))
  }
  const resumed = { ...start, tick: 41, ack: 10, feet: [780, 556] }
  assert.deepEqual(prediction.sample(resumed, 2000, idle, 11), resumed.feet)
  assert.deepEqual(prediction.sample({ ...resumed, tick: 42, ack: 11 }, 2000, idle, 11), resumed.feet)
})

test('A burst of five ticks never repeats held movement already accepted in an earlier tick', () => {
  const prediction = player()
  let latest = start
  for (let frame = 1; frame <= 90; frame += 1) {
    const now = (frame * 1000) / 60
    // At 450 ms the client learns that input 2 took effect at tick 6, even
    // though ticks 6–9 arrived together and the third refresh is in flight.
    if (now <= 200 || now >= 450) {
      const ticks = Math.max(0, Math.floor(now / 50) - 1)
      const ack = Math.ceil(ticks / 4)
      latest = {
        ...start,
        tick: 1 + ticks,
        ack,
        ackTick: 2 + (ack - 1) * 4,
        feet: [600 + ticks * 6.6, 556],
      }
    }
    const [x] = prediction.sample(latest, now, right, Math.ceil(now / 200))
    assert(Math.abs(x - (600 + now * 0.132)) < 0.001, `Unexpected movement at ${now} ms`)
  }
})

test('Prediction uses real street clearance and stops at another player, except passengers', () => {
  for (const [feet, nearby, limit] of [
    [[800, 556], new Map(), 807.5],
    [spawn, new Map([[2, [2, 620, 556, false]]]), 606],
    [spawn, new Map([[2, [2, 620, 556, true]]]), 633],
  ]) {
    const prediction = movementPrediction(nav)
    const view = { ...start, feet, nearby }
    prediction.sample(view, 0, idle, 0)
    for (let now = 10; now <= 250; now += 10) {
      const point = prediction.sample(view, now, right, 1)
      assert(nav.open(point) && point[0] <= limit + 0.001)
    }
    assert(prediction.sample(view, 260, right, 1)[0] > limit - 1)
  }
})
