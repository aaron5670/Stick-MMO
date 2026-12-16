import { gangOf } from './gangs.ts'
import { people } from './rift-city.ts'

// Courage, curiosity, sociability, nervousness, aggressiveness, loyalty, patience, confidence.
const profiles = {
  coward: [12, 25, 48, 80, 10, 40, 35, 18],
  curious: [58, 95, 54, 30, 30, 48, 74, 55],
  nervous: [26, 35, 42, 93, 15, 51, 43, 33],
  confident: [88, 24, 52, 15, 35, 60, 62, 92],
  social: [51, 62, 95, 46, 22, 82, 61, 57],
  loner: [48, 30, 10, 50, 24, 25, 71, 42],
  troublemaker: [74, 71, 57, 20, 92, 42, 23, 80],
  loyal: [83, 47, 75, 25, 73, 95, 53, 81],
  tourist: [47, 90, 68, 35, 12, 33, 90, 53],
  commuter: [65, 14, 25, 30, 28, 44, 12, 72],
}
type Kind = keyof typeof profiles
const locals: Kind[] = [
  'coward',
  'nervous',
  'tourist',
  'curious',
  'social',
  'loner',
  'curious',
  'commuter',
  'troublemaker',
  'confident',
]

// Integer mixing gives repeatable rolls without consuming a room-wide random stream.
export function roll(id: number, seed: number) {
  const n = (Math.floor(seed) * 7919 - id * 104_729) % 65_521
  return ((n * n) % 65_521) / 65_521
}

const residents = people.map((_, i) => {
  const id = -i - 1
  const kind: Kind = gangOf(id) ? 'loyal' : locals[i % locals.length]
  const [courage, curiosity, sociability, nervousness, aggressiveness, loyalty, patience, confidence] =
    profiles[kind].map((value, k) => Math.min(1, Math.max(0, (value + 16 * roll(id, k) - 8) / 100)))
  return Object.freeze({
    kind,
    courage,
    curiosity,
    sociability,
    nervousness,
    aggressiveness,
    loyalty,
    patience,
    confidence,
  })
})

export function personality(id: number) {
  return residents[-id - 1]
}

export const awareness = {
  radius: 165,
  runnerRadius: 76,
  quietMs: 1350,
  cooldownMs: 2200,
  scanMs: 200,
}
