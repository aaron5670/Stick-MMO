import { encounters } from '../../core/city/encounters.ts'
import { shotLife } from '../../core/city/pistol.ts'
import { takeHits } from '../../core/city/player-health.ts'
import { spawn } from '../../core/city/rift-city.ts'
import type { Solo, StreetFrame } from '../../core/protocol.ts'
import { maxHp, tickMs } from '../../core/protocol.ts'

// Only advance this simulation when there is no room snapshot.
export function startPedestrians(createDirector?: () => Parameters<typeof encounters>[0]): Solo {
  let crowd = encounters(createDirector?.())
  let life: { hp: number; respawnTick?: number } = { hp: maxHp }
  let ms = 0
  let shots: NonNullable<StreetFrame['shots']> = []
  const nearby: StreetFrame['nearby'] = new Map()

  return {
    reset() {
      crowd = encounters(createDirector?.())
      life = { hp: maxHp }
      shots = []
      ms = 0
    },
    // Standing figures still show contact offline. Defeated walkers stop
    // receiving hits immediately, even while their final stagger is visible.
    *targets(positions) {
      for (const [index, position] of positions.entries()) {
        const id = -index - 1
        if (!crowd.defeated.has(id)) {
          yield [id, position]
        }
      }
    },
    hit(shot, travel) {
      crowd.hit(shot, 0, travel.feet, travel.nav)
    },
    advance(travel, dt, input) {
      ms += dt * 1000
      const tick = ms / tickMs
      if (life.respawnTick !== undefined && tick >= life.respawnTick) {
        life = { hp: maxHp }
        travel.sync(spawn, ms / 1000, false, false, 0)
      }
      travel.advance(dt, life.hp ? input : [0, 0])
      const down = crowd.down(ms)
      const locate = () => (life.hp && !travel.riding ? travel.feet : undefined)
      const replies = crowd.respond(ms, locate, travel.nav)
      shots = shots.filter(([, shot]) => ms - shot.at < shotLife(shot)).concat(replies)
      takeHits(life, replies.filter(([, shot]) => shot.hit === 0).length, tick)
      if (!life.hp) {
        travel.stop()
      }
      return {
        id: 0,
        tick,
        ...life,
        down,
        shots,
        witnesses: crowd.witnesses(),
        reactions: crowd.street(
          ms,
          travel.nav,
          ([x, y]) => !!locate() && Math.hypot(x - travel.feet[0], y - travel.feet[1]) < 240
        ),
        nearby,
      }
    },
  }
}
