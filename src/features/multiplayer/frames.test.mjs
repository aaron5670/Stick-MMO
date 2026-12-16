import assert from 'node:assert/strict'
import test from 'node:test'
import { streetFrames } from './frames.ts'

// Regular 20 Hz arrivals. The first tick is due for display at firstDraw.
function steadyFrames(firstDraw = 100) {
  const frames = streetFrames()
  return {
    push: (state) => frames.push(state, firstDraw - 100 + (state.tick - 1) * 50),
    sample: frames.sample,
  }
}

test('Interpolates on the render clock, holds on stalls and drops departed walkers', () => {
  const frames = steadyFrames()
  assert.equal(frames.sample(0), undefined)
  const first = { tick: 1, changed: [[7, 10, 20, false]], removed: [], feet: [100, 100] }
  frames.push(first)
  assert.equal(frames.sample(100).nearby.get(7)[1], 10)
  frames.push({ ...first, tick: 2, changed: [[7, 16, 20, false]], feet: [100, 106] })
  frames.push(first)
  const halfway = frames.sample(125)
  assert.deepEqual(halfway.nearby.get(7), [7, 13, 20, false])
  assert.deepEqual(halfway.feet, [100, 103])
  assert.equal(frames.sample(400).nearby.get(7)[1], 16)
  frames.push({ ...first, tick: 3, changed: [], removed: [7] })
  assert.equal(frames.sample(500).nearby.size, 0)
})

test('Aiming across the left edge takes the short arc while moving right', () => {
  const frames = steadyFrames()
  const base = { removed: [], feet: [0, 0] }
  frames.push({ ...base, tick: 1, changed: [[7, 10, 20, false, 3.1]] })
  frames.sample(100)
  frames.push({ ...base, tick: 2, changed: [[7, 16, 20, false, -3.1]] })
  const halfway = frames.sample(125).nearby.get(7)
  assert.equal(halfway[1], 13)
  assert(Math.abs(halfway[4] - Math.PI) < 0.0001)
})

test('A resumed tab uses recent samples without losing unchanged walkers or crossing the gap on foot', () => {
  const frames = steadyFrames(50)
  for (let tick = 1; tick <= 100; tick += 1) {
    frames.push({
      tick,
      changed: tick === 1 ? [[9, 20, 30, false]] : [],
      removed: [],
      feet: [790, 370],
      riding: true,
    })
  }
  assert.equal(frames.sample(5000).nearby.size, 1)
  frames.push({ tick: 101, feet: [1296, 446], riding: false, changed: [], removed: [] })
  assert.deepEqual(frames.sample(5025).feet, [790, 370])
  assert.deepEqual(frames.sample(5050).feet, [1296, 446])
})

test('Only rooms that sent an initial shot list support firing, including after reconnect', () => {
  const first = { tick: 1, feet: [0, 0], changed: [], removed: [] }
  const current = steadyFrames()
  current.push({ ...first, shots: [] })
  current.push({ ...first, tick: 2 })
  assert.equal(current.sample(100).shots.length, 0)
  const older = steadyFrames()
  older.push(first)
  assert.equal(older.sample(100).shots, undefined)
})

test('Delayed pistol updates apply on the walking timeline, survive a stall and clear on departure', () => {
  const f = steadyFrames(50)
  const base = { feet: [0, 0], changed: [], removed: [] }
  const first = [9, { at: 100 }]
  const next = [9, { at: 200 }]
  f.push({ ...base, tick: 1, shots: [], changed: [[9, 40, 0, false]] })
  f.sample(50)
  f.push({ ...base, tick: 2, shots: [first] })
  f.push({ ...base, tick: 3 })
  assert.equal(f.sample(75).shots.length, 0)
  assert.deepEqual(f.sample(105).shots, [first])
  f.push({ ...base, tick: 2, shots: [first] })
  f.push({ ...base, tick: 4, shots: [next] })
  f.sample(175)
  assert.deepEqual(f.sample(350).shots, [first, next])
  f.push({ ...base, tick: 17 })
  assert.deepEqual(f.sample(1000).shots, [next])
  f.push({ ...base, tick: 18, removed: [9] })
  assert.deepEqual(f.sample(1050).shots, [])
})

test('Health changes on the authoritative tick and respawning never slides across the city', () => {
  const frames = steadyFrames()
  const base = { changed: [], removed: [], feet: [1200, 900] }
  frames.push({ ...base, tick: 1, hp: 10 })
  frames.sample(100)
  frames.push({ ...base, tick: 2, hp: 0, respawnTick: 62 })
  assert.equal(frames.sample(125).hp, 10)
  assert.equal(frames.sample(150).hp, 0)
  frames.push({ ...base, tick: 61, hp: 0, respawnTick: 62 })
  frames.sample(3100)
  frames.push({ ...base, tick: 62, hp: 100, feet: [600, 556] })
  assert.deepEqual(frames.sample(3125).feet, base.feet)
  assert.deepEqual(frames.sample(3150).feet, [600, 556])
})

test('Pedestrian replies finish playing without a player entry or a repeated event', () => {
  const frames = steadyFrames(50)
  const base = { changed: [], removed: [], feet: [0, 0] }
  const reply = [-7, { at: 50, hit: 1 }]
  frames.push({ ...base, tick: 1, shots: [reply], reactions: [{ id: -7, at: 0 }] })
  frames.sample(50)
  frames.push({ ...base, tick: 2 })
  assert.deepEqual(frames.sample(100).shots, [reply])
  assert.equal(frames.sample(100).reactions, undefined)
  frames.push({ ...base, tick: 16 })
  assert.deepEqual(frames.sample(800).shots, [])
})

test('Pursuers interpolate on the same timeline as walkers and only show search at its tick', () => {
  const frames = steadyFrames()
  const base = { changed: [], removed: [], feet: [600, 556] }
  const chase = { id: -23, at: 10, feet: [608, 617], angle: 1 }
  const search = { id: -23, at: 10, feet: [604, 621], searchAt: 100 }
  frames.push({ ...base, tick: 1, reactions: [chase] })
  frames.sample(100)
  frames.push({ ...base, tick: 2, reactions: [search] })
  assert.deepEqual(frames.sample(125).reactions, [{ ...chase, feet: [606, 619] }])
  assert.deepEqual(frames.sample(150).reactions, [search])
  assert.deepEqual(chase.feet, [608, 617])
})

test('Witness feet interpolate, emotions change on tick and a fresh stream forgets old reactions', () => {
  const frames = steadyFrames()
  const base = { removed: [], changed: [], feet: [0, 0] }
  frames.push({ ...base, tick: 1, witnesses: [{ id: -2, feet: [12, 15], emotion: 'frightened' }] })
  frames.sample(100)
  frames.push({ ...base, tick: 2, witnesses: [{ id: -2, feet: [18, 15], emotion: 'recovering' }] })
  assert.deepEqual(frames.sample(125).witnesses, [{ id: -2, feet: [15, 15], emotion: 'frightened' }])
  assert.equal(frames.sample(150).witnesses[0].emotion, 'recovering')
  frames.push({ ...base, tick: 3 })
  assert.equal(frames.sample(200).witnesses, undefined)
  const fresh = steadyFrames()
  fresh.push({ ...base, tick: 1 })
  assert.equal(fresh.sample(100).witnesses, undefined)
})

test('Moving neighbours keep the orb between updates and lose it on the confirmed tick', () => {
  const f = steadyFrames()
  const base = { removed: [], feet: [0, 0] }
  f.push({ ...base, tick: 1, changed: [[7, 10, 20, false, null, true]] })
  f.sample(100)
  f.push({ ...base, tick: 2, changed: [[7, 16, 20, false, 1, true]] })
  assert.deepEqual(f.sample(125).nearby.get(7), [7, 13, 20, false, null, true])
  f.push({ ...base, tick: 3, changed: [[7, 22, 20, false]] })
  assert.deepEqual(f.sample(175).nearby.get(7), [7, 19, 20, false, 1, true])
  assert.deepEqual(f.sample(200).nearby.get(7), [7, 22, 20, false])
})
