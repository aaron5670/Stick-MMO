import assert from 'node:assert/strict'
import test from 'node:test'
import { finaleSound } from './sound.ts'

test('Global audio seeks on unlock and late arrival, waits for impact and stops on shutdown', () => {
  const starts = []
  let stops = 0
  const context = {
    state: 'suspended',
    currentTime: 0,
    createBufferSource: () => ({
      connect: () => undefined,
      disconnect: () => undefined,
      stop() {
        stops += 1
      },
      start(...args) {
        starts.push(args)
      },
    }),
  }
  const lifetime = new AbortController()
  const play = finaleSound(context, {}, { duration: 17 }, lifetime.signal)
  play(-10)
  context.state = 'running'
  play(-2)
  play(-2)
  assert.deepEqual(starts, [[0, 8, 2]])
  context.currentTime = 2
  play(0)
  play(0)
  assert.deepEqual(starts[1], [0, 10, 7])
  context.currentTime = 7
  play(4)
  assert.equal(starts.length, 2)
  play()
  play(3)
  assert.deepEqual(starts[2], [0, 13, 4])
  lifetime.abort()
  assert.equal(stops, 3)
})
