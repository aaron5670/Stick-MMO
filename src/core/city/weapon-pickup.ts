import { distance } from './navigation.ts'
import type { Point } from './rift-city.ts'

export interface Equipment {
  akAt?: number
  orbAt?: number
  rpgAt?: number
  shotgunAt?: number
}

// Keep the original orb flag on the wire.
export function equippedWeapon({
  shotgunAt,
  akAt,
  orbAt,
  rpgAt,
}: Equipment): true | 'ak' | 'rpg' | 'shotgun' | undefined {
  if (shotgunAt !== undefined) {
    return 'shotgun'
  }
  if (akAt !== undefined) {
    return 'ak'
  }
  if (rpgAt !== undefined) {
    return 'rpg'
  }
  return orbAt === undefined ? undefined : true
}

function randomIndex(limit: number) {
  return crypto.getRandomValues(new Uint32Array(1))[0] % limit
}

export function weaponPickup(spots: Point[], slot: keyof Equipment, draw = randomIndex) {
  let index = draw(spots.length)
  return {
    get position() {
      return spots[index]
    },
    collect(ms: number, player: Equipment & { hp: number }, feet?: Point) {
      if (!player.hp) {
        player[slot] = undefined
      } else if (feet && player[slot] === undefined && distance(feet, spots[index]) <= 16) {
        player.shotgunAt = undefined
        player.akAt = undefined
        player.orbAt = undefined
        player.rpgAt = undefined
        player[slot] = ms
        index = (index + 1 + draw(spots.length - 1)) % spots.length
      }
    },
  }
}
