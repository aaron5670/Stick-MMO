import assert from 'node:assert/strict'
import test from 'node:test'
import { allowed } from '../server/room.ts'

test('Matchmaking and sockets require the correct browser origin', () => {
  const host = 'localhost:8080'
  assert.ok(allowed(new Headers({ host, origin: `https://${host}` })))
  assert.ok(allowed(new Headers({ host, origin: `http://${host}` })))
  assert.equal(allowed(new Headers({ host })), false)
  assert.equal(allowed(new Headers({ host, origin: 'https://example.org' })), false)
  assert.equal(allowed(new Headers({ host, origin: 'http://localhost:9000' })), false)
})
