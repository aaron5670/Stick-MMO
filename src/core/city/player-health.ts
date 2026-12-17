import { respawnTicks } from '../protocol.ts'
import type { Shot } from './pistol.ts'
import { resolveDamage } from './pistol.ts'

interface Life {
  hp: number
  respawnTick?: number
}

export function takeHit(player: Life, shot: Shot, tick: number) {
  if (!player.hp) {
    return
  }
  player.hp = Math.max(0, player.hp - resolveDamage(shot, 'player'))
  if (!player.hp) {
    player.respawnTick = tick + respawnTicks
  }
}
