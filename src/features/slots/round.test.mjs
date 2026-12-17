import assert from 'node:assert/strict'
import test from 'node:test'
import { initial, restore, spin } from './round.ts'

test('all 4096 equally likely stop triples give the weighted single-line pay table', () => {
  const counts = new Map()
  for (let n = 0; n < 4096; n += 1) {
    const random = Uint8Array.of(Math.floor(n / 256), Math.floor(n / 16), n)
    const { next, payout, jackpot } = spin(initial, random)
    assert.equal(jackpot, n === 0)
    assert.equal(next.balance, 99 + payout)
    counts.set(payout, (counts.get(payout) ?? 0) + 1)
  }
  assert.deepEqual(Object.fromEntries(counts), { 0: 3780, 6: 216, 12: 64, 25: 27, 60: 8, 250: 1 })
})

test('the last credit can lose on two sevens, but a short wallet cannot spin', () => {
  const wallet = { ...initial, balance: 1 }
  const miss = spin(wallet, Uint8Array.of(0, 0, 1))
  assert.equal(miss.near, true)
  assert.equal(miss.next.balance, 0)
  assert.equal(spin(miss.next, new Uint8Array(3)), undefined)
  assert.equal(spin({ ...wallet, bet: 2 }, new Uint8Array(3)), undefined)
  assert.equal(spin({ ...wallet, bet: -1 }, new Uint8Array(3)), undefined)
  assert.equal(wallet.balance, 1)
})

test('a saved draw already includes the stake and prize even on interrupted playback', () => {
  const { next } = spin({ ...initial, bet: 2 }, Uint8Array.of(16, 32, 240))
  assert.deepEqual(restore(JSON.stringify(next)), { bet: 2, balance: 598, stops: [0, 0, 0] })
  for (const raw of [
    '{',
    null,
    JSON.stringify({ ...initial, stops: [0, 0, 16] }),
    JSON.stringify({ ...initial, balance: -1 }),
  ]) {
    assert.deepEqual(restore(raw), initial)
  }
})
