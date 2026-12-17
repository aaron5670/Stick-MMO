import type { Wallet } from './round.ts'
import { initial, restore } from './round.ts'

const key = 'rift.slots.v1'

let session = initial
let memoryOnly = false
export function loadWallet() {
  if (memoryOnly) {
    return session
  }
  try {
    return restore(localStorage.getItem(key))
  } catch {
    return session
  }
}

export function saveWallet(wallet: Wallet) {
  session = wallet
  try {
    localStorage.setItem(key, JSON.stringify(wallet))
  } catch {
    memoryOnly = true
    // Storage can be disabled for standalone files. Keep this session playable.
  }
}
