import type { Finale } from '../protocol.ts'
import { tickMs } from '../protocol.ts'
import { places } from './rift-city.ts'

export const killLimit = 20
const phaseTicks = 10_000 / tickMs

export function randomArrival() {
  return places[Math.floor(Math.random() * places.length)].door
}

export function createRound() {
  const kills = new Map<number, number>()
  let finale: Finale | undefined
  return {
    get finale() {
      return finale
    },
    count(id: number) {
      return kills.get(id) ?? 0
    },
    leave(id: number) {
      kills.delete(id)
    },
    kill(id: number, tick: number) {
      if (finale || id < 0) {
        return
      }
      const total = this.count(id) + 1
      kills.set(id, total)
      if (total === killLimit) {
        finale = { winner: id, impact: tick + phaseTicks, restart: tick + 2 * phaseTicks }
      }
    },
    reset() {
      kills.clear()
      finale = undefined
    },
  }
}
