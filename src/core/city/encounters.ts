import { gangOf } from './gangs.ts'
import { distance } from './navigation.ts'
import type { Reaction } from './pedestrians.ts'
import { escapeFeet, pedestrianHealth, returnMs, routePosition, sprintMs } from './pedestrians.ts'
import type { Shot } from './pistol.ts'
import { range, shoot } from './pistol.ts'
import { absentWalkers } from './population.ts'
import { pursuit } from './pursuit.ts'
import type { Point } from './rift-city.ts'
import { rivalries } from './rivalries.ts'
import type { Travel } from './travel.ts'
import { witnesses } from './witnesses.ts'

type Streets = Pick<Travel['nav'], 'open' | 'clear' | 'route'>
type Locate = (id: number) => Point | undefined
interface Encounter {
  chase?: ReturnType<typeof pursuit>
  next: number
  observe?: boolean
  origin?: Point
  reaction: Reaction
  runnerAt?: number
  target?: number
}

// Temperament is independent of headwear. Only walking routes can be provoked.
const soloDefenders = new Set([-7, -9, -12, -15, -17, -21])
const alertRadius = 96
const firstReplyMs = 900
const backupDelayMs = 250

function civilianEscape(
  id: number,
  at: number,
  danger: Point,
  streets: Streets,
  displaced?: Point
): Reaction {
  const start = displaced ?? routePosition(id, at)
  const reaction: Reaction = { id, at, start: displaced }
  let fallback: Point | undefined
  const end = routePosition(id, at + returnMs)
  const away = Math.atan2(start[1] - danger[1], start[0] - danger[0])
  // Bounded search, checking both legs against the same street mask as players.
  for (const length of [108, 72, 36, 16]) {
    for (const turn of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
      const angle = away + (turn * Math.PI) / 8
      const p: Point = [start[0] + length * Math.cos(angle), start[1] + length * Math.sin(angle)]
      if (!streets.clear(start, p)) {
        continue
      }
      if (streets.clear(p, end)) {
        return { ...reaction, escape: p }
      }
      if (length <= 36) {
        fallback ??= p
      }
    }
  }
  // An interrupted witness can be on the far side of a corner from its moving route.
  if (displaced) {
    const refuge = fallback ?? start
    return { ...reaction, escape: refuge, via: streets.route(refuge, end) }
  }
  return reaction
}

// Only the simulation owns target IDs. Other clients receive poses and events.
export function encounters(director?: {
  owns: (id: number) => boolean
  release: (id: number, ms: number) => Point | undefined
  step: (
    ms: number,
    nav: Travel['nav'],
    reactions: Reaction[],
    defeated: ReadonlyMap<number, number>,
    near: (p: Point) => boolean,
    reserved: (id: number) => boolean
  ) => Reaction[]
}) {
  const health = pedestrianHealth()
  const active = new Map<number, Encounter>()
  const scan = rivalries()
  const ambient = witnesses((id) => available(id) && !director?.owns(id))

  let absent: number[] = []
  function resize(players: number, ms: number) {
    absent = absentWalkers(players)
    for (const id of absent) {
      endDuel(id)
      active.delete(id)
      ambient.cancel(id)
      director?.release(id, ms)
    }
  }

  function available(id: number) {
    return !(absent.includes(id) || active.has(id) || health.defeated.has(id))
  }

  function position(id: number, at: number) {
    return active.get(id)?.reaction.feet ?? ambient.feet(id, at) ?? routePosition(id, at)
  }

  function provoke(id: number, attacker: number, at: number, seen: Point, delay = 0, origin?: Point) {
    const chase = pursuit(id, at, origin ?? position(id, at), seen, delay)
    ambient.cancel(id)
    active.set(id, { reaction: chase.reaction, target: attacker, next: at + firstReplyMs + delay, chase })
  }

  // Only rival encounters are reciprocal. Player zero is the offline hero.
  function endDuel(id: number) {
    const rival = active.get(id)?.target
    if (rival !== undefined && rival < 0) {
      active.delete(rival)
      active.delete(id)
    }
  }

  // Sample the group once per confirmed hit. Helpers never relay an alert
  // or switch from one player to another.
  function alertGang(id: number, at: number, attacker: number, seen: Point, members: readonly number[]) {
    const origin = position(id, at)
    let delay = backupDelayMs
    for (const ally of members) {
      if (
        ally === id ||
        absent.includes(ally) ||
        health.defeated.has(ally) ||
        distance(origin, position(ally, at)) > alertRadius
      ) {
        continue
      }
      endDuel(ally)
      if (!active.has(ally) || active.get(ally)?.reaction.returning) {
        provoke(ally, attacker, at, seen, delay)
        delay += backupDelayMs
      }
    }
  }

  function stagger(id: number, current?: Reaction) {
    // Hold the final stagger at the actual point of defeat.
    if (current?.feet) {
      active.set(id, { reaction: { id, at: current.at, feet: current.feet }, next: current.at })
    } else if (!current?.escape) {
      active.delete(id)
    }
  }

  function flee(id: number, at: number, feet: Point, streets: Streets, origin?: Point) {
    // Visitors far from home need the moving return path. Nearby witnesses
    // retain the timed, reproducible detour from their displaced position.
    const start = origin ?? ambient.feet(id, at)
    const reaction = civilianEscape(id, at, feet, streets, start)
    if (origin) {
      reaction.feet = origin
      reaction.via = undefined
    }
    active.set(id, {
      reaction,
      origin,
      next: at + firstReplyMs,
      runnerAt: reaction.escape ? at + 150 : undefined,
    })
  }

  function hit(shot: Shot, attacker: number, feet: Point, streets: Streets) {
    ambient.notice(shot.at, feet, streets.clear)
    health.apply(shot)
    const { hit: id, at, remainingHp } = shot
    if (id === undefined || remainingHp === undefined) {
      return
    }
    const gang = gangOf(id)
    endDuel(id)
    const current = active.get(id)?.reaction
    const origin = director?.release(id, at) ?? current?.feet
    if (!remainingHp) {
      const displaced = origin ?? ambient.feet(id, at)
      stagger(id, displaced ? { id, at, feet: displaced } : current)
    } else if (!current || current.returning) {
      if (gang || soloDefenders.has(id)) {
        provoke(id, attacker, at, feet, 0, origin)
      } else {
        flee(id, at, feet, streets, origin)
      }
    }
    ambient.cancel(id)
    if (gang) {
      alertGang(id, at, attacker, feet, gang.members)
    }
  }

  function pursue(
    ms: number,
    encounter: Encounter,
    chase: ReturnType<typeof pursuit>,
    locate: Locate,
    streets: Streets
  ) {
    const { target, reaction } = encounter
    const to = target === undefined ? undefined : locate(target)
    const phase = chase.step(ms, to, streets)
    if (phase === 'home') {
      active.delete(reaction.id)
    } else if (phase === 'return') {
      encounter.target = undefined
    } else if (phase === 'search') {
      // Give a player who reappears time to react before the next reply.
      encounter.next = Math.max(encounter.next, ms + chase.resumeMs)
    } else if (to && target !== undefined && ms - reaction.at >= 350) {
      return defend(ms, encounter, chase.reaction.feet, target, to, streets)
    }
    reaction.angle = undefined
  }

  function defend(
    ms: number,
    encounter: Encounter,
    from: Point,
    target: number,
    to: Point,
    streets: Streets
  ) {
    const gap = distance(from, to)
    const { reaction, next } = encounter
    // Commit to the visible direction just before release so moving sideways
    // can dodge a reply. Give players breathing room after the opening pair.
    if (reaction.angle === undefined || ms < next - 180 || gap > range) {
      reaction.angle = Math.atan2(to[1] - from[1], to[0] - from[0])
    }
    if (ms < next || gap > range || gap < 1) {
      return
    }
    const aim: Point = [Math.cos(reaction.angle) * gap, Math.sin(reaction.angle) * gap]
    encounter.next = ms + (ms - reaction.at < 1600 ? 1100 : 1850)
    return shoot(ms, from, aim, streets.open, [[target, to]], { clear: streets.clear })
  }

  function alertWitnesses(ms: number, encounter: Encounter, streets: Streets) {
    const { reaction } = encounter
    const { id } = reaction
    const age = ms - reaction.at
    if (encounter.runnerAt !== undefined && ms >= encounter.runnerAt) {
      encounter.runnerAt = undefined
      if (age < sprintMs && !health.defeated.has(id)) {
        ambient.notice(ms, reaction.start ?? routePosition(id, reaction.at), streets.clear, true)
      }
    }
  }

  // Off-route civilians sprint from their visible position. Reuse the
  // pursuit walk home for corners and long returns after the refuge pause.
  function fleeFromEvent(ms: number, encounter: Encounter, origin: Point) {
    const { reaction } = encounter
    const age = ms - reaction.at
    const refuge = reaction.escape ?? origin
    if (age < 1500) {
      reaction.feet = escapeFeet(origin, refuge, age)
      return
    }
    const home = pursuit(reaction.id, ms, refuge, refuge, 0)
    home.reaction.returning = true
    encounter.chase = home
    encounter.reaction = home.reaction
    encounter.origin = undefined
  }

  function reply(ms: number, encounter: Encounter, locate: Locate, streets: Streets) {
    if (encounter.origin) {
      alertWitnesses(ms, encounter, streets)
      fleeFromEvent(ms, encounter, encounter.origin)
      return
    }
    if (encounter.chase) {
      return pursue(ms, encounter, encounter.chase, locate, streets)
    }
    const { reaction, target } = encounter
    const { id } = reaction
    const age = ms - reaction.at
    if (age >= (encounter.observe ? 1350 : returnMs)) {
      active.delete(id)
      return
    }
    if (target === undefined) {
      alertWitnesses(ms, encounter, streets)
      return
    }
    return rivalReply(ms, encounter, target, streets)
  }

  function rivalReply(ms: number, encounter: Encounter, target: number, streets: Streets) {
    const { reaction } = encounter
    const { id } = reaction
    const age = ms - reaction.at
    const from = routePosition(id, ms)
    const to = routePosition(target, ms)
    if (distance(from, to) > range || !streets.clear(from, to)) {
      endDuel(id)
      return
    }
    if (encounter.observe || age < 350 || distance(from, to) < 1) {
      return
    }
    const aim: Point = [to[0] - from[0], to[1] - from[1]]
    reaction.angle = Math.atan2(aim[1], aim[0])
    if (ms < encounter.next) {
      return
    }
    const shot = shoot(ms, from, aim, streets.open, [[target, to]], { clear: streets.clear })
    health.apply(shot)
    if (shot.remainingHp === 0) {
      endDuel(id)
    }
    encounter.next = ms + 1100
    return shot
  }

  function respond(ms: number, locate: Locate, streets: Streets) {
    scan(ms, available, streets.clear, (first, second, observe) => {
      const next = ms + firstReplyMs
      active.set(first, { reaction: { id: first, at: ms }, target: second, observe, next })
      active.set(second, {
        reaction: { id: second, at: ms },
        target: first,
        observe,
        next: next + backupDelayMs,
      })
    })
    const shots: [number, Shot][] = []
    for (const [id, encounter] of active) {
      const shot = reply(ms, encounter, locate, streets)
      if (shot) {
        ambient.notice(ms, shot.from, streets.clear)
        shots.push([id, shot])
      }
    }
    ambient.step(ms, streets)
    return shots
  }

  function down(ms: number) {
    const ids = health.down(ms)
    for (const id of ids) {
      active.delete(id)
    }
    return absent.concat(ids.filter((id) => !absent.includes(id)))
  }

  function reactions() {
    return Array.from(active.values(), ({ reaction }) => ({ ...reaction }))
  }

  function street(ms: number, nav: Travel['nav'], near: (p: Point) => boolean) {
    const rows = reactions()
    if (director) {
      const unavailable = new Map(health.defeated)
      for (const id of absent) {
        unavailable.set(id, ms)
      }
      rows.push(...director.step(ms, nav, rows, unavailable, near, ambient.reserved))
    }
    return rows
  }
  return {
    resize,
    hit,
    respond,
    street,
    reactions,
    witnesses: ambient.sample,
    defeated: health.defeated,
    down,
  }
}
