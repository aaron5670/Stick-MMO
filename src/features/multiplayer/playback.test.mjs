import assert from 'node:assert/strict'
import test from 'node:test'
import { distance } from '../../core/city/navigation.ts'
import { pedestrianPositions } from '../../core/city/pedestrians.ts'
import { tickMs } from '../../core/protocol.ts'
import { streetFrames } from './frames.ts'

function snapshot(tick) {
  const feet = [tick * 6.6, 20]
  return {
    tick,
    feet,
    ack: tick,
    changed: [[7, ...feet, false]],
    removed: [],
    reactions: [{ id: -23, feet }],
    witnesses: [{ id: -4, feet }],
  }
}

for (const fps of [30, 60, 120]) {
  test(`A 250 ms delivery gap at ${fps} FPS holds live positions and recovers without skipping steps`, () => {
    const stream = streetFrames()
    let tick = 0
    let previous
    let previousWalker
    let held = 0
    for (let frame = 0; frame < 3 * fps; frame += 1) {
      const now = (frame * 1000) / fps
      while (tick * tickMs <= now && (tick < 10 || now >= 700)) {
        const arrival = tick < 10 ? tick * tickMs : Math.max(tick * tickMs, 700)
        tick += 1
        stream.push(snapshot(tick), arrival)
      }
      const view = stream.sample(now)
      const [, x] = view.nearby.get(7)
      const [, walker] = pedestrianPositions(view.tick * tickMs, view.reactions, undefined, view.routineMs)
      assert.equal(view.reactions[0].feet[0], x)
      assert.equal(view.witnesses[0].feet[0], x)
      if (previous && now >= 200) {
        const step = x - previous.nearby.get(7)[1]
        assert(step >= 0 && step <= (132 / fps) * 1.16, `Step ${step} at ${now} ms`)
        if (step === 0) {
          held += 1
          assert.equal(view.tick, 10)
        }
        const walk = distance(previousWalker, walker)
        assert(walk > 0 && walk <= (35 / fps) * 1.16, `Pedestrian step ${walk} at ${now} ms`)
      }
      previousWalker = walker
      previous = view
    }
    assert(held > 0)
    assert(tick - previous.tick <= 2.5, 'Playback converges again')
  })
}

test('Jitter increases the delay, then steady arrivals restore the two-tick buffer', () => {
  const stream = streetFrames()
  function run(from, until, jitter) {
    let view
    for (let tick = from; tick <= until; tick += 1) {
      const now = tick * tickMs + (tick % 2 ? jitter : 0)
      stream.push(snapshot(tick), now)
      view = stream.sample(now)
      assert.equal(stream.latest().ack, tick)
    }
    return until - view.tick
  }
  assert.equal(run(1, 30, 0), 2)
  const lag = run(31, 120, 25)
  assert(lag > 2.5 && lag <= 3.1, String(lag))
  assert(Math.abs(run(121, 220, 0) - 2) < 0.15)
})

test('Long stalls bound routine walking and resume with ordered deltas intact', () => {
  const stream = streetFrames()
  stream.push(snapshot(1), 0)
  stream.sample(100)
  const stopped = stream.sample(2000)
  assert.equal(stopped.tick, 1)
  assert(stopped.routineMs <= 200)
  assert.equal(stream.sample(2400).routineMs, stopped.routineMs)
  for (let tick = 2; tick <= 60; tick += 1) {
    stream.push(
      { ...snapshot(tick), changed: tick === 4 ? [[8, 1, 2, false]] : [], removed: tick === 5 ? [7] : [] },
      3000
    )
  }
  const resumed = stream.sample(3000)
  assert(resumed.tick >= 57)
  assert.deepEqual([...resumed.nearby.keys()], [8])
})

test('Several arrivals in one render frame retain the original acknowledgement tick', () => {
  const stream = streetFrames()
  stream.push(snapshot(1), 0)
  stream.sample(0)
  for (let tick = 2; tick <= 6; tick += 1) {
    stream.push({ ...snapshot(tick), ack: tick < 3 ? 1 : 7 }, 250)
  }
  assert.equal(stream.latest().ack, 7)
  assert.equal(stream.latest().ackTick, 3)
  assert.equal(stream.sample(250).ack, 1)
})
