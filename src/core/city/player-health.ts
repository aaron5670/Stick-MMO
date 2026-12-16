import { respawnTicks } from '../protocol.ts'
import type { Shot } from './pistol.ts'

interface Life {
  hp: number
  respawnTick?: number
}

export function takeHit(player: Life, shot: Shot, tick: number) {
  if (!player.hp) {
    return
  }
  const damage = shot.orb ? 20 : 10
  player.hp = Math.max(0, player.hp - (shot.rpg ? 40 : damage))
  if (!player.hp) {
    player.respawnTick = tick + respawnTicks
  }
}
