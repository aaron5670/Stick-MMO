import { encounters } from '../../core/city/encounters.ts'
import { createHearts } from '../../core/city/hearts.ts'
import { walkers } from '../../core/city/pedestrians.ts'
import { shotLife } from '../../core/city/pistol.ts'
import { takeHit } from '../../core/city/player-health.ts'
import { spawn } from '../../core/city/rift-city.ts'
import { createRiftOrb } from '../../core/city/rift-orb.ts'
import { contacts, createRpg } from '../../core/city/rpg.ts'
import type { Solo, StreetFrame } from '../../core/protocol.ts'
import { maxHp, tickMs } from '../../core/protocol.ts'

// Only advance this simulation when there is no room snapshot.
export function startPedestrians(
  createDirector?: () => Parameters<typeof encounters>[0],
  score?: (points: number) => void
): Solo {
  let hearts = createHearts()
  let orb = createRiftOrb()
  let rpg = createRpg()
  let crowd = encounters(createDirector?.())
  let life: {
    hp: number
    rpgAt?: number
    orbAt?: number
    healing?: StreetFrame['healing']
    respawnTick?: number
  } = {
    hp: maxHp,
  }
  let points = 0
  let ms = 0
  let shots: NonNullable<StreetFrame['shots']> = []
  const nearby: StreetFrame['nearby'] = new Map()

  return {
    reset() {
      hearts = createHearts()
      orb = createRiftOrb()
      rpg = createRpg()
      crowd = encounters(createDirector?.())
      life = { hp: maxHp }
      shots = []
      points = 0
      ms = 0
    },
    // Defeated walkers stop
    // receiving hits immediately, even while their final stagger is visible.
    *targets(positions) {
      for (const [id, position] of walkers(positions)) {
        if (!crowd.defeated.has(id)) {
          yield [id, position]
        }
      }
    },
    hit(shot, travel) {
      for (const contact of contacts(shot)) {
        crowd.hit(contact, 0, travel.feet, travel.nav)
        if (contact.remainingHp === 0) {
          points += 1
          score?.(points)
        }
      }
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
      for (const [, shot] of replies) {
        if (shot.hit === 0) {
          takeHit(life, shot, tick)
        }
      }
      hearts.advance(ms)
      hearts.collect(ms, life, locate())
      orb.collect(ms, life, locate())
      rpg.collect(ms, life, locate())
      if (!life.hp) {
        if (points) {
          points = 0
          score?.(points)
        }
        travel.stop()
      }
      const visible = ([x, y]: typeof travel.feet) =>
        Math.abs(x - travel.feet[0]) <= 320 && Math.abs(y - travel.feet[1]) <= 256
      return {
        id: 0,
        tick,
        ...life,
        hearts: hearts.visible(visible),
        rpgPickup: visible(rpg.position) ? rpg.position : undefined,
        orbPickup: visible(orb.position) ? orb.position : undefined,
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
