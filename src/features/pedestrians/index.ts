import { encounters } from '../../core/city/encounters.ts'
import { createHearts } from '../../core/city/hearts.ts'
import { createKalashnikov } from '../../core/city/kalashnikov.ts'
import { walkers } from '../../core/city/pedestrians.ts'
import { shotLife } from '../../core/city/pistol.ts'
import { takeHit } from '../../core/city/player-health.ts'
import { spawn } from '../../core/city/rift-city.ts'
import { createRiftOrb } from '../../core/city/rift-orb.ts'
import { createRound, randomArrival } from '../../core/city/round.ts'
import { contacts, createRpg } from '../../core/city/rpg.ts'
import { createShotgun } from '../../core/city/shotgun.ts'
import type { Solo, StreetFrame } from '../../core/protocol.ts'
import { maxHp, tickMs } from '../../core/protocol.ts'

// Only advance this simulation when there is no room snapshot.
export function startPedestrians(
  createDirector?: () => Parameters<typeof encounters>[0],
  score?: (points: number) => void
): Solo {
  let hearts = createHearts()
  let orb = createRiftOrb()
  let ak = createKalashnikov()
  let shotgun = createShotgun()
  let rpg = createRpg()
  function createCrowd() {
    const simulation = encounters(createDirector?.())
    simulation.resize(1, 0)
    return simulation
  }
  let crowd = createCrowd()
  let life: {
    hp: number
    akAt?: number
    shotgunAt?: number
    rpgAt?: number
    orbAt?: number
    healing?: StreetFrame['healing']
    respawnTick?: number
  } = {
    hp: maxHp,
  }
  const round = createRound()
  let points = 0
  let ms = 0
  let shots: NonNullable<StreetFrame['shots']> = []
  const nearby: StreetFrame['nearby'] = new Map()

  function respawn(travel: Parameters<Solo['advance']>[0], tick: number) {
    const { finale } = round
    if (finale && tick >= finale.restart) {
      round.reset()
      life = { hp: maxHp }
      points = 0
      score?.(0)
      travel.sync(randomArrival(), ms / 1000, false, false, 0)
    } else if (finale && tick >= finale.impact) {
      life = { hp: 0, respawnTick: finale.restart }
    } else if (life.respawnTick !== undefined && tick >= life.respawnTick) {
      life = { hp: maxHp }
      travel.sync(spawn, ms / 1000, false, false, 0)
    }
  }

  return {
    reset() {
      round.reset()
      hearts = createHearts()
      orb = createRiftOrb()
      ak = createKalashnikov()
      shotgun = createShotgun()
      rpg = createRpg()
      crowd = createCrowd()
      life = { hp: maxHp }
      shots = []
      points = 0
      ms = 0
    },
    // Defeated walkers stop
    // receiving hits immediately, even while their final stagger is visible.
    *targets(positions) {
      for (const [id, position] of walkers(positions, crowd.down(ms))) {
        if (!crowd.defeated.has(id)) {
          yield [id, position]
        }
      }
    },
    hit(shot, travel) {
      for (const contact of contacts(shot)) {
        crowd.hit(contact, 0, travel.feet, travel.nav)
        if (contact.remainingHp === 0) {
          round.kill(0, ms / tickMs)
          points += 1
          score?.(points)
        }
      }
    },
    advance(travel, dt, input) {
      ms += dt * 1000
      const tick = ms / tickMs
      respawn(travel, tick)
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
      ak.collect(ms, life, locate())
      shotgun.collect(ms, life, locate())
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
        finale: round.finale,
        kills: round.count(0),
        tick,
        ...life,
        hearts: hearts.visible(visible),
        akPickup: visible(ak.position) ? ak.position : undefined,
        shotgunPickup: visible(shotgun.position) ? shotgun.position : undefined,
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
