import assert from 'node:assert/strict'
import test from 'node:test'
import { bloodEffects } from './blood.ts'

function sample(effects, now) {
  const drawn = []
  effects.paint(now, (...args) => drawn.push(args))
  return drawn
}

test('Confirmed hits spatter once, including lethal NPC hits and player zero offline', () => {
  const effects = bloodEffects()
  const shot = { to: [44, 80], angle: 0, variant: 0 }
  effects.hit(shot, 0)
  effects.hit({ ...shot, hit: -3 }, 0)
  assert.deepEqual(sample(effects, 0), [])
  const npc = { ...shot, hit: -1, remainingHp: 0 }
  effects.hit(npc, 0)
  effects.hit(npc, 10)
  effects.hit({ ...shot, hit: 0, variant: 1 }, 0)
  effects.hit({ ...shot, hit: 12, angle: Math.PI }, 0)
  assert.deepEqual(sample(effects, 100), [
    [[50, 80], 1, 21, 3],
    [[50, 80], 1, 57, 39],
    [[38, 80], -1, 21, 3],
  ])
})

test('Ground frames survive the shot, then expire independently at ten minutes', () => {
  const effects = bloodEffects()
  const first = { hit: 1, to: [50, 80], angle: -Math.PI / 2, variant: 0 }
  effects.hit(first, 0)
  effects.hit(first, 400)
  effects.hit({ ...first, angle: Math.PI / 2 }, 500)
  const settled = [
    [[50, 74], 1, 107, undefined],
    [[50, 86], 1, 179, undefined],
  ]
  assert.deepEqual(sample(effects, 1500), settled)
  assert.deepEqual(sample(effects, 599_999), settled)
  assert.deepEqual(sample(effects, 600_000), settled.slice(1))
  assert.deepEqual(sample(effects, 600_500), [])
})
