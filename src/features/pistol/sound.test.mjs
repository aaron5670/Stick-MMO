import assert from 'node:assert/strict'
import test from 'node:test'
import { shotMix, streetShots } from './mix.ts'

test('Street audio follows the four preview levels and darkens with distance in every direction', () => {
  const distances = [0, 48, 132, 240]
  const mixes = distances.map((d) => shotMix(d, 0))
  assert.deepEqual(
    mixes.map(({ gain }) => Math.round(gain * 100)),
    [100, 63, 28, 10]
  )
  assert.deepEqual(
    mixes.map(({ cutoff }) => cutoff),
    [18_000, 12_500, 4700, 1950]
  )
  assert.deepEqual(
    mixes.map(({ echo }) => echo),
    [1, 1.12, 1.62, 2.45]
  )
  assert.equal(shotMix(0, -240).pan, 0)
  assert.equal(shotMix(36, 48).gain, shotMix(60, 0).gain)
  assert.equal(shotMix(-48, 0).pan, -shotMix(48, 0).pan)
  for (let d = 1; d < 320; d += 1) {
    assert(shotMix(d, 0).gain < shotMix(d - 1, 0).gain)
  }
  assert.equal(shotMix(320, 0), undefined)
})

test('One sound per remote player and NPC release, even at the same tick, without self echoes or stale tails', () => {
  const sounds = []
  const listen = streetShots((mix) => sounds.push(mix))
  const view = {
    tick: 9,
    id: 1,
    nearby: new Map([[2, [2, 52, 100, false]]]),
    shots: [
      [1, { at: 500 }],
      [2, { at: 500 }],
      [-1, { at: 500 }],
      [-2, { at: 100 }],
    ],
  }
  const sample = () => listen(view, [100, 100], [[232, 100]])
  sample()
  assert.deepEqual(sounds, [])
  view.tick = 10
  sample()
  sample()
  view.tick += 1
  sample()
  assert.deepEqual(sounds, [shotMix(-48, 0), shotMix(132, 0)])
  view.id = 0
  view.shots = [[-1, { at: 500 }]]
  sample()
  sample()
  assert.equal(sounds.length, 3)
})
