import assert from 'node:assert/strict'
import test from 'node:test'
import { cadence } from './cadence.ts'

function street() {
  const sounds = []
  const listen = cadence((step) => sounds.push(step))
  const travel = { riding: false, feet: [600, 556], cabin: [790, 269] }
  const view = { id: 1, tick: 0, nearby: new Map() }
  const crowd = []
  function frame() {
    listen(travel, view, crowd)
    view.tick += 1
  }
  return { travel, view, crowd, sounds, frame }
}

test('Full player speed gives 21 alternating contacts in five seconds at any frame rate', () => {
  for (const hz of [20, 60, 120]) {
    const { frame, travel, view, sounds } = street()
    for (let i = 0; i <= 5 * hz; i += 1) {
      travel.feet = [600 + (i * 132) / hz, 556]
      view.tick = (i * 20) / hz
      frame()
    }
    assert.equal(sounds.length, 21)
    for (const [i, step] of sounds.entries()) {
      assert.equal(step.slot % 2, 1 - (i % 2))
      assert.equal(step.gain, 1)
      assert.equal(step.pan, 0)
    }
  }
})

test('Remote players attenuate, lose treble and pan relative to each listener', () => {
  const { sounds, view, frame } = street()
  for (let tick = 0; tick <= 4; tick += 1) {
    for (const [i, dx] of [-30, 60, -90, 120, 150].entries()) {
      view.nearby.set(i + 2, [i + 2, 600 + dx, 536 + tick * 5, false])
    }
    frame()
  }
  assert.deepEqual(
    sounds.map((s) => Math.round(s.gain * 100)),
    [68, 38, 17, 8]
  )
  assert.deepEqual(
    sounds.map((s) => Math.sign(s.pan)),
    [-1, 1, -1, 1]
  )
  assert(sounds.every((s, i) => !i || s.cutoff < sounds[i - 1].cutoff))
})

test('Each surface has separate sneakers and crew boots with quieter NPC footsteps online and offline', () => {
  for (const [x, y, surface] of [
    [600, 556, 0],
    [980, 645, 1],
    [940, 1020, 2],
    [740, 1020, 1],
  ]) {
    for (const id of [0, 1]) {
      const { travel, view, sounds, frame, crowd } = street()
      view.id = id
      travel.feet = [x, y]
      for (let n = 0; n <= 7; n += 1) {
        crowd[0] = [x - 30, y - 7 + n]
        crowd[1] = [x + 30, y - 7 + n]
        frame()
      }
      assert.deepEqual(
        sounds.map((s) => Math.floor(s.slot / 8)),
        [3 + surface, surface]
      )
      assert(sounds.every((s) => s.gain === 0.68 * 0.65))
    }
  }
})

test('Only five nearest moving neighbours compete with the hero, including an offscreen walker', () => {
  const { travel, view, sounds, frame } = street()
  for (let n = 0; n <= 4; n += 1) {
    travel.feet = [600, 540 + n * 4]
    for (const id of [7, 6, 5, 4, 3, 2]) {
      view.nearby.set(id, [id, 600 + id * 20, travel.feet[1], false])
    }
    view.nearby.set(8, [8, 610, 540, false])
    frame()
  }
  assert.equal(sounds.length, 6)
  assert.equal(sounds[0].gain, 1)
  assert.equal(sounds.at(-1).gain, 0.08)
})

test('No ghost steps across stalls, rides, defeat, disappearance, reconnects or long jumps', () => {
  const { travel, view, sounds, frame, crowd } = street()
  for (let n = 0; n < 16; n += 1) {
    travel.feet = [600 + n * 4, 556]
    travel.riding = n >= 3 && n < 8
    view.hp = n >= 10 && n < 14 ? 0 : 100
    view.down = n % 3 ? [-1] : []
    crowd[0] = [640 + n * 2, 556]
    if (n % 4) {
      view.nearby.set(2, [2, 600 + n * 5, 580, travel.riding])
    } else {
      view.nearby.clear()
    }
    frame()
  }
  travel.feet = [840, 645]
  view.nearby.clear()
  frame()
  view.tick -= 1
  frame()
  view.tick += 30
  travel.feet = [860, 645]
  frame()
  view.id = 0
  travel.feet = [880, 645]
  frame()
  for (let n = 0; n < 20; n += 1) {
    frame()
  }
  assert.deepEqual(sounds, [])
})
