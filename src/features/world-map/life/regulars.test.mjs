import assert from 'node:assert/strict'
import test from 'node:test'
import { routinePosition } from '../../../core/city/routines.ts'
import { act, actor } from '../animation/acting.ts'
import { regular } from './regulars.ts'

test('A losing VIP changes mood between the pawn shop and the casino and drops the act after a hit', () => {
  const stops = new Map()
  const moods = new Set()
  const vip = actor(36)
  for (let ms = 0; ms < 65_000; ms += 250) {
    stops.clear()
    const [x] = routinePosition(-37, ms, stops)
    const stop = stops.get(-37)
    if (!stop || stop.at <= vip.interrupted) {
      continue
    }
    const mid = (stop.at + stop.until) / 2
    act(vip, mid, undefined, undefined, stop)
    if (vip.gesture) {
      moods.add(vip.gesture)
      assert.equal(vip.gesture, x > 2300 ? 'excited' : 'frustrated')
    }
    assert.equal(regular(-37, { ...stop, event: 'social' }), undefined)
    act(vip, mid, { id: -37, at: mid })
    assert.equal(vip.gesture, 'surprise')
  }
  assert.equal(moods.size, 2)
})
