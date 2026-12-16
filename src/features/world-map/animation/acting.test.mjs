import assert from 'node:assert/strict'
import test from 'node:test'
import { act, actor } from './acting.ts'
import { advance, limbs } from './gait.ts'

test('opposing turns have distinct silhouettes and a late observer samples the same pose', () => {
  const first = actor(22)
  const hello = { kind: 'talk', turn: 0.5, facing: 1, reply: false }
  act(first, 3000, undefined, hello)
  const second = actor(23)
  act(second, 3000, undefined, { kind: 'talk', turn: -0.5, facing: -1, reply: true })
  assert.equal(first.gesture, 'wave')
  assert.equal(second.gesture, 'listen')
  const late = actor(22)
  act(late, 3000, undefined, hello)
  assert.deepEqual(first, late)
  act(first, 4300, undefined, { ...hello, turn: 1.55 })
  assert.equal(first.gesture, 'nod')
})

test('escape cancels social acting, then catches breath and recovers', () => {
  const a = actor(1)
  const hello = { kind: 'talk', turn: 0.5, facing: 1, reply: false }
  const r = { at: 0, id: -2, escape: [100, 100] }
  act(a, 90, r, hello)
  assert.equal(a.gesture, 'surprise')
  act(a, 520, r, hello)
  assert.equal(a.gesture, 'fear')
  act(a, 1180, r)
  assert.equal(a.gesture, 'exhausted')
  act(a, 1890, r)
  assert.equal(a.gesture, 'relief')
  act(a, 4010)
  assert.equal(a.gesture, undefined)
})

test('contact cancels displacement on both axes with the other foot aloft', () => {
  const g = {
    moveTo() {
      return this
    },
    lineTo() {
      return this
    },
  }
  const a = actor(4)
  a.dx = 0.8
  a.dy = 0.6
  a.walk = 1
  a.step = 7
  a.cycle = 0.1
  limbs(g, a, 0, -29, true)
  const { x, y } = a
  a.cycle += 2 / 28
  limbs(g, a, 0, -29, true)
  assert(Math.abs(a.x + 1.6 - x) < 1e-8)
  assert(Math.abs(a.y + 1.2 - y) < 1e-8)
  a.cycle += 0.5
  limbs(g, a, 0, -29, true)
  assert(a.y < 0)
})

test('emotion interrupts a greeting, search suppresses the cue and it cannot replay on return', () => {
  const a = actor(0)
  const cue = { layer: 'emotion', at: 10, duration: 2800, gesture: 'frustrated', facing: -1 }
  const greeting = { kind: 'talk', turn: 0.4, reply: false, facing: 1 }
  act(a, 400, undefined, greeting, undefined, cue)
  assert.equal(a.gesture, 'frustrated')
  assert.equal(a.facing, -1)
  assert.equal(a.speaking, false)
  act(a, 700, { id: -1, at: 0, searchAt: 200 }, greeting, undefined, cue)
  assert.equal(a.gesture, 'confused')
  act(a, 1500, undefined, undefined, undefined, cue)
  assert.equal(a.gesture, undefined)
})

test('idle poses include quiet intervals and vary by actor and visit', () => {
  const gestures = new Set()
  const stop = { at: 0, until: Number.POSITIVE_INFINITY }
  for (let i = 0; i < 8; i += 1) {
    const a = actor(i)
    for (let ms = 0; ms < 45_000; ms += 200) {
      act(a, ms, undefined, undefined, stop)
      gestures.add(a.gesture)
    }
  }
  assert(gestures.has(undefined))
  assert.equal(gestures.size, 11)
})

test('vertical running bounds the step and moving cues keep travel facing', () => {
  const a = actor(0)
  advance(a, 0, 2, 0.2, true, false)
  assert(a.step <= 4.5)
  assert.equal(a.cycle, 2 / (4 * a.step))
  advance(a, 2, 0, 0.2, false, false)
  act(a, 500, undefined, undefined, undefined, {
    at: 0,
    duration: 1000,
    gesture: 'point',
    layer: 'social',
    facing: -1,
  })
  assert.equal(a.facing, 0)
})

test('Witness and encounter poses supersede shopping and conversation', () => {
  const a = actor(1)
  const browse = { kind: 'browse', turn: 0.4, facing: 1 }
  act(a, 1000, undefined, browse)
  assert.equal(a.gesture, 'point')
  const witness = { action: 'investigate', emotion: 'curious', at: 1000, facing: -1 }
  act(a, 1400, undefined, { ...browse, kind: 'talk' }, undefined, undefined, witness)
  assert.equal(a.gesture, 'inspect')
  assert.equal(a.speaking, false)
  act(a, 1450, { id: -2, at: 1400 }, browse, undefined, undefined, witness)
  assert.equal(a.gesture, 'surprise')
})
