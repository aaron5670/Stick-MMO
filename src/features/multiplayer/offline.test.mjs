import assert from 'node:assert/strict'
import test from 'node:test'
import { connect } from './index.ts'

test('A standalone file reports offline without browser networking or timers', () => {
  const lifetime = new AbortController()
  const messages = []
  globalThis.location = new URL('file:///stick-mmo.html')
  try {
    connect(lifetime.signal, (message) => messages.push(message))
    lifetime.abort()
    assert.deepEqual(messages, ['Offline'])
  } finally {
    Reflect.deleteProperty(globalThis, 'location')
  }
})
