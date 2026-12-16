import { respawnTicks } from '../protocol.ts'

interface Life {
  hp: number
  respawnTick?: number
}

export function takeHits(player: Life, count: number, tick: number) {
  if (!(player.hp && count)) {
    return
  }
  player.hp = Math.max(0, player.hp - count * 10)
  if (!player.hp) {
    player.respawnTick = tick + respawnTicks
  }
}
