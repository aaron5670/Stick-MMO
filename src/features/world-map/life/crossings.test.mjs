import assert from 'node:assert/strict'
import test from 'node:test'
import { cable } from '../../../core/city/rift-city.ts'
import { crossings } from './crossings.ts'

test('The banner clears both boarding zones and flies alongside the moving cabin', () => {
  const banners = []
  const stage = {
    performer: () => undefined,
    stamp: (id, x, y) => {
      if (id === 'draft') {
        banners.push([x, y])
      }
    },
  }
  for (const dock of [cable.from, cable.to]) {
    crossings(stage, 2, dock, dock)
  }
  assert.deepEqual(banners, [])
  crossings(stage, 2, [1900, 350], [1900, 350])
  assert.equal(banners.length, 1)
  assert.ok(Math.abs(banners[0][0] - 1900) < 86)
})
