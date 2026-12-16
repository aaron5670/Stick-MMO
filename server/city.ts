import { bearing } from '../src/core/city/bearing.ts'
import { cityMask, footprint, overlap } from '../src/core/city/collision.ts'
import { encounters } from '../src/core/city/encounters.ts'
import { createHearts } from '../src/core/city/hearts.ts'
import { createKalashnikov } from '../src/core/city/kalashnikov.ts'
import { createNavigation, distance } from '../src/core/city/navigation.ts'
import type { Reaction } from '../src/core/city/pedestrians.ts'
import { pedestrianPositions, routePosition, walkers } from '../src/core/city/pedestrians.ts'
import type { Shot } from '../src/core/city/pistol.ts'
import { canFire } from '../src/core/city/pistol.ts'
import { takeHit } from '../src/core/city/player-health.ts'
import type { Point } from '../src/core/city/rift-city.ts'
import { bounds, spawn } from '../src/core/city/rift-city.ts'
import { createRiftOrb } from '../src/core/city/rift-orb.ts'
import { createRound, randomArrival } from '../src/core/city/round.ts'
import { contacts, createRpg, playerShot, rocketReach } from '../src/core/city/rpg.ts'
import { createShotgun } from '../src/core/city/shotgun.ts'
import type { Travel } from '../src/core/city/travel.ts'
import { createTravel } from '../src/core/city/travel.ts'
import { equippedWeapon } from '../src/core/city/weapon-pickup.ts'
import type { Command, Neighbour, Snapshot } from '../src/core/protocol.ts'
import { defeated, maxHp, tickMs } from '../src/core/protocol.ts'

import { cityDirector } from '../src/features/city-director/index.ts'

import { roomScores } from './scores.ts'

const nav = createNavigation(bounds, cityMask())
const idle: Point = [0, 0]
const cell = 128
const columns = Math.ceil(bounds.width / cell)
const row = (n: number) => Math.floor(n / cell)
const bucket = ([x, y]: Point) => row(y) * columns + row(x)

interface Walker {
  ack: number
  aim?: Point
  akAt?: number
  axis: Point
  expires: number
  healing?: Snapshot['healing']
  hp: number
  id: number
  lastSnapshot?: number
  look?: number
  orbAt?: number
  pending?: Command
  position: Point
  respawnTick?: number
  rpgAt?: number
  scores?: Snapshot['scores']
  seen: Map<number, Neighbour>
  shot?: Shot
  shotgunAt?: number
  travel: Travel
}

function neighbour(
  { id, position: [x, y], travel, look, shotgunAt, akAt, orbAt, rpgAt }: Walker,
  prev?: Neighbour
): Neighbour {
  const equipped = equippedWeapon({ shotgunAt, akAt, orbAt, rpgAt })
  if (
    prev &&
    prev[1] === x &&
    prev[2] === y &&
    prev[3] === travel.riding &&
    (prev[4] ?? undefined) === look &&
    prev[5] === equipped
  ) {
    return prev
  }
  if (equipped) {
    return [id, x, y, travel.riding, look ?? null, equipped]
  }
  return look === undefined ? [id, x, y, travel.riding] : [id, x, y, travel.riding, look]
}

function equipmentSnapshot({ shotgunAt, akAt, rpgAt, orbAt }: Walker) {
  if (shotgunAt !== undefined) {
    return { shotgunAt }
  }
  if (akAt !== undefined) {
    return { akAt }
  }
  if (rpgAt !== undefined) {
    return { rpgAt }
  }
  return orbAt === undefined ? {} : { orbAt }
}

function healthSnapshot({ hp, respawnTick }: Walker) {
  return respawnTick === undefined ? { hp } : { hp, respawnTick }
}

function point(value: unknown): value is Point {
  return Array.isArray(value) && value.length === 2 && value.every(Number.isFinite)
}

function command(value: unknown): value is Command {
  if (!value || typeof value !== 'object' || !('seq' in value) || !Number.isSafeInteger(value.seq)) {
    return false
  }
  if ('axis' in value) {
    if (!point(value.axis)) {
      return false
    }
    const magnitude = Math.hypot(...value.axis)
    return magnitude === 0 || (magnitude >= 0.99 && value.axis.every((n) => Math.abs(n) <= 1))
  }
  return (
    'ride' in value &&
    typeof value.ride === 'boolean' &&
    'path' in value &&
    Array.isArray(value.path) &&
    value.path.length > 0 &&
    value.path.length <= 64 &&
    value.path.every(point)
  )
}

// The browser does the expensive route search. The server verifies the entire
// proposal starting at its own position, with a bounded amount of work per tick.
function validPath(from: Point, path: Point[]) {
  let budget = 4096
  let last = from
  for (const to of path) {
    budget -= distance(last, to)
    if (budget < 0 || !nav.clear(last, to)) {
      return false
    }
    last = to
  }
  return true
}

function applyInput(player: Walker, tick: number) {
  const input = player.pending
  if (tick >= player.expires) {
    player.axis = idle
  }
  if (!input) {
    return
  }
  player.pending = undefined
  player.ack = input.seq
  player.travel.stop()
  player.axis = idle
  if ('axis' in input) {
    player.axis = input.axis
    player.expires = tick + 500 / tickMs
  } else if (validPath(player.travel.feet, input.path)) {
    player.travel.follow(input.path, input.ride)
  }
}

function* arrivals([cx, cy]: Point): Generator<Point> {
  yield [cx, cy]
  yield [cx + 40, cy]
  for (let ring = 1; ring <= 12; ring += 1) {
    for (let y = -ring; y <= ring; y += 1) {
      for (let x = -ring; x <= ring; x += 1) {
        if (Math.max(Math.abs(x), Math.abs(y)) === ring) {
          yield [cx + x * 32, cy + y * 16]
        }
      }
    }
  }
}

export function createCity(seed?: number, round = createRound()) {
  const players = new Map<string, Walker>()
  const byId = new Map<number, Walker>()
  const cells = Array.from({ length: columns * Math.ceil(bounds.height / cell) }, () => new Set<Walker>())
  const hearts = createHearts()
  const orb = createRiftOrb()
  const rpg = createRpg()
  const ak = createKalashnikov()
  const shotgun = createShotgun()
  const crowd = encounters(cityDirector({ seed }))
  let witnesses: ReturnType<typeof crowd.witnesses> = []
  let reactions: Reaction[] = []
  let responses: [number, Shot][] = []
  const scores = roomScores()
  const deaths = new Map<number, number>()
  let positions = pedestrianPositions(0)
  let down: number[] = []
  let tick = 0
  let serial = 0

  function* nearby([cx, cy]: Point, dx: number, dy: number) {
    for (let y = Math.max(0, row(cy - dy)); y <= row(cy + dy); y += 1) {
      for (let x = Math.max(0, row(cx - dx)); x <= Math.min(columns - 1, row(cx + dx)); x += 1) {
        yield* cells[y * columns + x] ?? []
      }
    }
  }

  function available(p: Point, id: number) {
    for (const other of nearby(p, footprint.width, footprint.height)) {
      if (other.id !== id && other.hp && !other.travel.riding && overlap(p, other.position)) {
        return false
      }
    }
    return true
  }

  function vacant(origin: Point, id: number): Point {
    for (const p of arrivals(origin)) {
      if (nav.open(p) && available(p, id)) {
        return p
      }
    }
    throw new Error('No open pavement near arrival')
  }

  function resizeCrowd() {
    crowd.resize(players.size, tick * tickMs)
    down = crowd.down(tick * tickMs)
    reactions = reactions.filter((reaction) => !down.includes(reaction.id))
    witnesses = crowd.witnesses()
  }

  function eliminate(player: Walker, restart: number) {
    player.hp = 0
    player.respawnTick = restart
    player.travel.stop()
    player.pending = undefined
    player.axis = idle
    player.aim = undefined
    player.look = undefined
    player.orbAt = undefined
    player.shotgunAt = undefined
    player.akAt = undefined
    player.rpgAt = undefined
    player.healing = undefined
    player.shot = undefined
  }

  function join(session: string) {
    serial += 1
    const id = serial
    const position = vacant(spawn, id)
    const travel = createTravel(
      nav,
      position,
      (p) => available(p, id),
      (dock) => vacant(dock, id)
    )
    const player: Walker = {
      id,
      hp: maxHp,
      travel,
      position,
      axis: idle,
      expires: 0,
      ack: 0,
      seen: new Map(),
    }
    if (round.finale && tick >= round.finale.impact) {
      eliminate(player, round.finale.restart)
    }
    players.set(session, player)
    resizeCrowd()
    byId.set(id, player)
    scores.join(id)
    cells[bucket(position)].add(player)
  }

  function leave(session: string) {
    const player = players.get(session)
    if (player) {
      cells[bucket(player.position)].delete(player)
      byId.delete(player.id)
      scores.leave(player.id)
      round.leave(player.id)
      players.delete(session)
      resizeCrowd()
    }
  }

  function input(session: string, value: unknown) {
    const player = players.get(session)
    if (!player?.hp) {
      return
    }
    if (value && typeof value === 'object' && 'look' in value) {
      const { look } = value
      if (look === null) {
        player.look = undefined
      } else if (typeof look === 'number' && Number.isInteger(look) && Math.abs(look) <= 180) {
        player.look = (look * Math.PI) / 180
      }
    }
    if (command(value) && value.seq > (player.pending?.seq ?? player.ack)) {
      player.pending = value
    }
  }

  function fire(session: string, value: unknown) {
    const player = players.get(session)
    // Held input uses a browser clock. Allow one queued press across up to three
    // ticks of delivery jitter, but never shorten the room's cooldown.
    const queuedTicks = player?.shot?.rpg || player?.shot?.shotgun ? 3 : Number(!!player?.shot?.ak)
    if (
      player?.hp &&
      !player.travel.riding &&
      !player.aim &&
      point(value) &&
      canFire(value, (tick + 1 + queuedTicks) * tickMs, player.shot?.at, player.shot)
    ) {
      player.aim = value
    }
  }

  function* targets(player: Walker): Generator<[number, Point]> {
    for (const target of walkers(positions, down)) {
      if (!crowd.defeated.has(target[0])) {
        yield target
      }
    }
    const extent = player.rpgAt === undefined ? 192 : rocketReach
    for (const other of nearby(player.position, extent, extent)) {
      if (other !== player && other.hp && !other.travel.riding) {
        yield [other.id, other.position]
      }
    }
  }

  function move(player: Walker) {
    const { travel, position } = player
    const elapsed = (tick * tickMs) / 1000
    if (player.respawnTick === undefined) {
      applyInput(player, tick)
      travel.advance(tickMs / 1000, player.axis, elapsed)
    } else {
      if (tick < player.respawnTick) {
        return
      }
      travel.sync(
        vacant(round.finale?.restart === tick ? randomArrival() : spawn, player.id),
        elapsed,
        false,
        false,
        0
      )
      player.hp = maxHp
      player.respawnTick = undefined
    }
    player.position = travel.riding ? travel.cabin : travel.feet
    if (bucket(position) !== bucket(player.position)) {
      cells[bucket(position)].delete(player)
      cells[bucket(player.position)].add(player)
    }
  }

  function locate(id: number) {
    const target = byId.get(id)
    return target?.hp && !target.travel.riding ? target.position : undefined
  }

  function playerShots() {
    for (const player of players.values()) {
      const { aim } = player
      if (!(aim && player.hp) || player.travel.riding) {
        player.aim = undefined
        continue
      }
      if (!canFire(aim, tick * tickMs, player.shot?.at, player.shot)) {
        continue
      }
      player.aim = undefined
      player.shot = playerShot(tick * tickMs, player.position, aim, nav, targets(player), player)
      for (const contact of contacts(player.shot)) {
        crowd.hit(contact, player.id, player.position, nav)
        if (contact.remainingHp === 0) {
          round.kill(player.id, tick)
          scores.npcKill(player.id)
        }
      }
    }
  }

  function applyHit(source: number, shot: Shot) {
    const player = shot.hit === undefined ? undefined : byId.get(shot.hit)
    if (!player?.hp) {
      return
    }
    takeHit(player, shot, tick)
    if (!player.hp) {
      deaths.set(player.id, source)
      round.kill(source, tick)
      player.travel.stop()
      player.axis = idle
      player.look = undefined
    }
  }

  function resolveHits() {
    playerShots()
    responses = crowd.respond(tick * tickMs, locate, nav)
    // Resolve all releases before damage. Only the hit crossing zero earns points.
    deaths.clear()
    for (const player of players.values()) {
      if (player.shot?.at === tick * tickMs) {
        for (const contact of contacts(player.shot)) {
          applyHit(player.id, contact)
        }
      }
    }
    for (const [source, shot] of responses) {
      applyHit(source, shot)
    }
    scores.settle(deaths)
  }

  function advance() {
    tick += 1
    const { finale } = round
    if (finale && tick === finale.impact) {
      for (const player of players.values()) {
        eliminate(player, finale.restart)
      }
    }
    advanceStreet()
  }

  function advanceStreet() {
    const { finale } = round
    down = crowd.down(tick * tickMs)
    positions = pedestrianPositions(tick * tickMs, reactions.concat(witnesses))
    for (const player of players.values()) {
      move(player)
    }
    if (finale && tick === finale.restart) {
      round.reset()
      for (const player of players.values()) {
        scores.join(player.id)
      }
      responses = []
      return
    }
    resolveHits()
    hearts.advance(tick * tickMs)
    for (const player of players.values()) {
      const feet = locate(player.id)
      hearts.collect(tick * tickMs, player, feet)
      orb.collect(tick * tickMs, player, feet)
      ak.collect(tick * tickMs, player, feet)
      shotgun.collect(tick * tickMs, player, feet)
      rpg.collect(tick * tickMs, player, feet)
    }
    // Visibility follows the new position after this tick’s pursuit step.
    reactions = crowd.street(tick * tickMs, nav, (p) =>
      Array.from(nearby(p, 240, 240)).some(
        (player) => !!locate(player.id) && distance(p, player.position) < 240
      )
    )
    witnesses = crowd.witnesses()
    for (const { id, feet } of reactions.concat(witnesses)) {
      if (feet) {
        positions[-id - 1] = feet
      }
    }
  }

  function visibleWeapons(visible: (p: Point) => boolean) {
    return {
      ...(visible(ak.position) ? { akPickup: ak.position } : {}),
      ...(visible(shotgun.position) ? { shotgunPickup: shotgun.position } : {}),
      ...(visible(rpg.position) ? { rpgPickup: rpg.position } : {}),
      ...(visible(orb.position) ? { orbPickup: orb.position } : {}),
    }
  }

  function localCrowd([x, y]: Point, fresh: boolean, shots: [number, Shot][]) {
    function visible([px, py]: Point) {
      return Math.abs(x - px) <= 320 && Math.abs(y - py) <= 256
    }
    if (fresh) {
      for (const event of responses) {
        if (visible(positions[-event[0] - 1])) {
          shots.push(event)
        }
      }
    }
    // Both live feet and timed escapes can leave a visible routine unoccupied.
    const hidden = down.slice()
    function nearbyReaction({ id, feet, escape: refuge }: Reaction) {
      if (visible(positions[-id - 1])) {
        return true
      }
      if ((feet || refuge) && visible(routePosition(id, tick * tickMs))) {
        hidden.push(id)
      }
      return false
    }
    const local = reactions.filter(nearbyReaction)
    const observers = witnesses.filter(nearbyReaction)
    return {
      hearts: hearts.visible(visible),
      ...visibleWeapons(visible),
      ...(observers.length ? { witnesses: observers } : {}),
      ...(local.length ? { reactions: local } : {}),
      ...(hidden.length ? { down: hidden } : {}),
    }
  }

  function leaderDirection(viewer: Walker) {
    const { leader } = scores
    if (!leader || leader === viewer.id || viewer.seen.has(leader)) {
      return
    }
    const target = byId.get(leader)
    if (target) {
      const [x, y] = target.position
      return { distantLeader: [leader, bearing(x - viewer.position[0], y - viewer.position[1])] as const }
    }
  }

  // Include a margin around the largest camera. Send only entries, changes and
  // exits over the ordered socket, never the positions of distant players.
  function afterImpact() {
    return tick >= (round.finale?.impact ?? Number.POSITIVE_INFINITY)
  }

  function snapshot(session: string): Snapshot | undefined {
    const viewer = players.get(session)
    if (!viewer) {
      return
    }
    // Send an explicit initial list, even when empty. Older rooms omit it and
    // disconnect clients that send a message they don't handle.
    const initial = viewer.lastSnapshot === undefined
    const fresh = viewer.lastSnapshot !== tick
    viewer.lastSnapshot = tick
    const {
      position: [cx, cy],
      seen,
      travel,
      ack,
    } = viewer
    const shots: [number, Shot][] = []
    function collect({ id, shot }: Walker) {
      if (fresh && shot?.at === tick * tickMs) {
        shots.push([id, shot])
      }
    }
    collect(viewer)
    const changed: Neighbour[] = []
    const current = new Map<number, Neighbour>()
    for (const other of nearby(viewer.position, 320, 256)) {
      const {
        id,
        position: [px, py],
      } = other
      if (
        other === viewer ||
        afterImpact() ||
        defeated(tick, other.respawnTick) ||
        Math.abs(px - cx) > 320 ||
        Math.abs(py - cy) > 256
      ) {
        continue
      }
      collect(other)
      const prev = seen.get(id)
      const entry = neighbour(other, prev)
      current.set(id, entry)
      if (entry !== prev) {
        changed.push(entry)
      }
    }
    const removed = Array.from(seen.keys()).filter((id) => !current.has(id))
    viewer.seen = current
    const rows = scores.snapshot()
    const changedScores = viewer.scores !== rows
    viewer.scores = rows
    return {
      tick,
      id: viewer.id,
      kills: round.count(viewer.id),
      finale: round.finale,
      ...(changedScores ? { scores: rows } : {}),
      ...leaderDirection(viewer),
      ...healthSnapshot(viewer),
      ...equipmentSnapshot(viewer),
      ...(viewer.healing ? { healing: viewer.healing } : {}),
      ...localCrowd(viewer.position, fresh, shots),
      ...(initial || shots.length ? { shots } : {}),
      ack,
      feet: travel.feet,
      riding: travel.riding,
      waiting: travel.waiting,
      remaining: travel.path.length,
      changed,
      removed,
    }
  }
  return { join, leave, input, fire, advance, snapshot }
}
