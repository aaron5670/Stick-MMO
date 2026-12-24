import assert from 'node:assert/strict'
import test from 'node:test'
import { tickMs } from '../../../core/protocol.ts'
import { shows } from './shows.ts'

test('A bribe follows the speaker only during their beat, including late arrivals and interruption', () => {
  const row = { line: 'bribe', at: 1000, ambientUntil: 3000, id: -9, feet: [1120, 1990] }
  function sample(ms, reaction) {
    const props = []
    shows(
      {
        performer: () => undefined,
        stamp: (key, x, y) => {
          if (key.startsWith('business')) {
            props.push([x, y])
          }
        },
      },
      ms / 1000,
      { tick: ms / tickMs, reactions: [reaction] }
    )
    return props
  }
  assert.deepEqual(sample(950, row), [])
  assert.deepEqual(sample(2200, row), [[1135, 1968]])
  assert.deepEqual(sample(2300, { ...row, ambientUntil: 0 }), [])
  assert.deepEqual(sample(3000, row), [])
})
