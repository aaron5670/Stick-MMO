import { bearing } from '../src/core/city/bearing.ts'
import { createBlackjack } from '../src/core/city/blackjack.ts'
import { atCasino, lobby, nearbySeat, walkCasino } from '../src/core/city/casino.ts'
import { cityMask, footprint, overlap } from '../src/core/city/collision.ts'
import { encounters } from '../src/core/city/encounters.ts'
import { createFortune, nearFortune } from '../src/core/city/fortune.ts'
import { createHearts } from '../src/core/city/hearts.ts'
import { createKalashnikov } from '../src/core/city/kalashnikov.ts'
import { createNavigation, distance } from '../src/core/city/navigation.ts'
import type { Reaction } from '../src/core/city/pedestrians.ts'
import { pedestrianPositions, routePosition, walkers } from '../src/core/city/pedestrians.ts'
import type { Shot } from '../src/core/city/pistol.ts'
import { canFire } from '../src/core/city/pistol.ts'
import { takeHit } from '../src/core/city/player-health.ts'
import { offDuty } from '../src/core/city/population.ts'
import type { Point } from '../src/core/city/rift-city.ts'
import { bounds, spawn } from '../src/core/city/rift-city.ts'
import { createRiftOrb } from '../src/core/city/rift-orb.ts'
import { createWheel, nearWheel } from '../src/core/city/roulette.ts'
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
import { shotHistory } from './shot-history.ts'

const nav = createNavigation(bounds, cityMask())
const idle: Point = [0, 0]
const cell = 128
const columns = Math.ceil(bounds.width / cell)
const row = (n: number) => Math.floor(n / cell)
const bucket = ([x, y]: Point) => row(y) * columns + row(x)

interface Walker {
  ack: number
  aim?: { offset: Point; cursor?: Point; viewTick?: number }
  akAt?: number
  axis: Point
  casino?: Point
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
  seat?: number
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

function steerGuest(player: Walker, value: unknown) {
  if (
    command(value) &&
    'axis' in value &&
    value.indoor === true &&
    value.seq > (player.pending?.seq ?? player.ack)
  ) {
    player.pending = value
  }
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
  const table = createBlackjack()
  const wheel = createWheel()
  const fortune = createFortune()
  const players = new Map<string, Walker>()
  const byId = new Map<number, Walker>()
  const cells = Array.from({ length: columns * Math.ceil(bounds.height / cell) }, () => new Set<Walker>())
  const hearts = createHearts()
  const orb = createRiftOrb()
  const rpg = createRpg()
  const ak = createKalashnikov()
  const shotgun = createShotgun()
  const director = cityDirector({ seed })
  const crowd = encounters(director, offDuty)
  let witnesses: ReturnType<typeof crowd.witnesses> = []
  let reactions: Reaction[] = []
  let responses: [number, Shot][] = []
  const history = shotHistory()
  const scores = roomScores()
  const deaths = new Map<number, number>()
  let positions = pedestrianPositions(0)
  let down = crowd.down(0)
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
      if (
        !other.casino &&
        other.id !== id &&
        other.hp &&
        !other.travel.riding &&
        overlap(p, other.position)
      ) {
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

  function eliminate(player: Walker, restart: number) {
    table.leave(player.id, tick * tickMs)
    wheel.leave(player.id, tick * tickMs)
    fortune.leave(player.id, tick * tickMs)
    player.seat = undefined
    player.casino = undefined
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
    byId.set(id, player)
    scores.join(id)
    cells[bucket(position)].add(player)
  }

  function leave(session: string) {
    const player = players.get(session)
    if (player) {
      cells[bucket(player.position)].delete(player)
      table.disconnect(player.id, tick * tickMs)
      wheel.disconnect(player.id, tick * tickMs)
      fortune.disconnect(player.id, tick * tickMs)
      byId.delete(player.id)
      scores.leave(player.id)
      round.leave(player.id)
      players.delete(session)
    }
  }

  function visit(player: Walker, inside: unknown) {
    if (
      inside === true &&
      !player.casino &&
      !round.finale &&
      !player.travel.riding &&
      atCasino(player.position)
    ) {
      player.casino = lobby
      player.travel.stop()
      player.aim = undefined
      player.look = undefined
      player.pending = undefined
      player.axis = idle
    } else if (inside === false && player.casino) {
      table.leave(player.id, tick * tickMs)
      wheel.leave(player.id, tick * tickMs)
      fortune.leave(player.id, tick * tickMs)
      player.seat = undefined
      player.casino = undefined
      player.axis = idle
      player.pending = undefined
      player.travel.sync(vacant(player.position, player.id), (tick * tickMs) / 1000, false, false, 0)
    }
  }

  function claimSeat(player: Walker, seat: unknown) {
    if (!player.casino) {
      return
    }
    if (seat === null) {
      player.seat = undefined
    } else if (
      typeof seat === 'number' &&
      player.seat === undefined &&
      nearbySeat(player.casino) === seat &&
      !Array.from(players.values()).some((other) => other.seat === seat)
    ) {
      player.seat = seat
      player.axis = idle
      player.pending = undefined
    }
  }

  function input(session: string, value: unknown) {
    const player = players.get(session)
    if (!player?.hp) {
      return
    }
    if (value && typeof value === 'object' && 'casino' in value) {
      visit(player, value.casino)
      return
    }
    if (player.casino) {
      indoorInput(player, player.casino, value)
      return
    }
    if (value && typeof value === 'object' && 'indoor' in value) {
      return
    }
    streetInput(player, value)
  }

  function wheelInput(player: Walker, feet: Point, action: unknown) {
    if (player.seat !== undefined || round.finale || table.seated(player.id) || !nearWheel(feet)) {
      return
    }
    wheel.command(player.id, action, tick * tickMs)
    if (wheel.seated(player.id)) {
      player.axis = idle
      player.pending = undefined
    }
  }

  function blackjackInput(player: Walker, feet: Point, action: unknown) {
    if (player.seat === undefined && !round.finale) {
      table.command(player.id, feet, action, tick * tickMs)
      if (table.seated(player.id)) {
        player.axis = idle
        player.pending = undefined
      }
    }
  }
  function indoorInput(player: Walker, feet: Point, value: unknown) {
    if (value && typeof value === 'object' && 'fortune' in value) {
      if (
        player.seat !== undefined ||
        round.finale ||
        wheel.seated(player.id) ||
        table.seated(player.id) ||
        !nearFortune(feet)
      ) {
        return
      }
      fortune.command(player.id, value.fortune, tick * tickMs)
      if (fortune.seated(player.id)) {
        player.axis = idle
        player.pending = undefined
      }
      return
    }
    if (!fortune.seated(player.id)) {
      otherGames(player, feet, value)
    }
  }
  function otherGames(player: Walker, feet: Point, value: unknown) {
    if (value && typeof value === 'object' && 'roulette' in value) {
      wheelInput(player, feet, value.roulette)
      return
    }
    if (wheel.seated(player.id)) {
      return
    }
    handleCasinoInput(player, feet, value)
  }
  function handleCasinoInput(player: Walker, feet: Point, value: unknown) {
    if (value && typeof value === 'object' && 'blackjack' in value) {
      blackjackInput(player, feet, value.blackjack)
      return
    }
    if (table.seated(player.id)) {
      return
    }
    if (value && typeof value === 'object' && 'seat' in value) {
      claimSeat(player, value.seat)
    } else if (player.seat === undefined) {
      steerGuest(player, value)
    }
  }

  function streetInput(player: Walker, value: unknown) {
    if (value && typeof value === 'object' && 'look' in value) {
      const { look } = value
      if (look === null) {
        player.look = undefined
      } else if (typeof look === 'number' && Number.isInteger(look) && Math.abs(look) <= 180) {
        player.look = (look * Math.PI) / 180
      }
    }
    const newest = player.pending?.seq ?? player.ack
    if (command(value) && value.seq > newest) {
      player.pending = value
    }
  }

  function request(value: unknown, [x, y]: Point) {
    // Older clients send only a direction offset.
    if (point(value)) {
      return { offset: value }
    }
    if (!value || typeof value !== 'object' || !('cursor' in value) || !('viewTick' in value)) {
      return
    }
    const { cursor, viewTick } = value
    if (
      !point(cursor) ||
      typeof viewTick !== 'number' ||
      !Number.isFinite(viewTick) ||
      viewTick < 0 ||
      viewTick > tick
    ) {
      return
    }
    const offset: Point = [cursor[0] - x, cursor[1] - y]
    return { cursor, viewTick, offset }
  }

  function fire(session: string, value: unknown) {
    const player = players.get(session)
    if (!player?.hp || player.casino || player.travel.riding || player.aim) {
      return
    }
    // Held input uses a browser clock. Allow one queued press across up to three
    // ticks of delivery jitter, but never shorten the room's cooldown.
    const queuedTicks = player.shot?.rpg || player.shot?.shotgun ? 3 : Number(!!player.shot?.ak)
    const aim = request(value, player.position)
    if (aim && canFire(aim.offset, (tick + 1 + queuedTicks) * tickMs, player.shot?.at, player.shot)) {
      player.aim = aim
    }
  }

  function* liveTargets(group: Iterable<Walker> = players.values()): Generator<[number, Point]> {
    for (const target of walkers(positions, down)) {
      if (!crowd.defeated.has(target[0])) {
        yield target
      }
    }
    for (const other of group) {
      if (!other.casino && other.hp && !other.travel.riding) {
        yield [other.id, other.position]
      }
    }
  }

  function* targets(player: Walker, viewTick?: number): Generator<[number, Point]> {
    // Include up to 250 ms of movement past the edge of a blast.
    const extent = rocketReach + 33
    for (const [id, feet] of liveTargets(nearby(player.position, extent, extent))) {
      if (id !== player.id) {
        yield [id, history.sample(id, feet, viewTick)]
      }
    }
  }

  function move(player: Walker) {
    const { travel, position } = player
    const elapsed = (tick * tickMs) / 1000
    if (player.respawnTick === undefined) {
      applyInput(player, tick)
      if (player.casino) {
        player.casino = walkCasino(player.casino, player.axis, tickMs / 1000)
        return
      }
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
    return target?.hp && !target.casino && !target.travel.riding ? target.position : undefined
  }

  // A hit quiets both ends of a firefight even when the players move on.
  const fights = new Map<number, { feet: Point; until: number }>()
  function fighting(id: number, feet: Point) {
    director.fight(tick * tickMs, feet)
    fights.set(id, { feet, until: tick + 15_000 / tickMs })
  }
  function makeSpace() {
    if (tick % 10 || (players.size < 4 && !fights.size)) {
      return
    }
    const clusters: Point[] = []
    for (const [id, fight] of fights) {
      if (tick >= fight.until) {
        fights.delete(id)
      } else if (!clusters.some((p) => distance(p, fight.feet) < 120)) {
        clusters.push(fight.feet)
      }
    }
    for (const player of players.values()) {
      const center = locate(player.id)
      if (center && !clusters.some((p) => distance(p, center) < 180) && streetCount(center) >= 4) {
        clusters.push(center)
      }
    }
    for (const center of clusters) {
      crowd.giveSpace(tick * tickMs, center, nav.clear)
    }
  }

  function streetCount(p: Point) {
    let count = 0
    for (const player of nearby(p, 240, 240)) {
      if (locate(player.id) && distance(p, player.position) < 240) {
        count += 1
      }
    }
    return count
  }

  function release(player: Walker, aim: NonNullable<Walker['aim']>) {
    // Recompute the line from authoritative feet if the shooter moved after clicking.
    const offset: Point = aim.cursor
      ? [aim.cursor[0] - player.position[0], aim.cursor[1] - player.position[1]]
      : aim.offset
    if (Math.hypot(...offset) < 1) {
      return
    }
    player.shot = playerShot(
      tick * tickMs,
      player.position,
      offset,
      nav,
      targets(player, aim.viewTick),
      player
    )
    for (const contact of contacts(player.shot)) {
      crowd.hit(contact, player.id, player.position, nav)
      if (contact.remainingHp === 0) {
        round.kill(player.id, tick)
        scores.npcKill(player.id)
      }
    }
  }

  function playerShots() {
    for (const player of players.values()) {
      const { aim } = player
      if (!(aim && player.hp) || player.travel.riding) {
        player.aim = undefined
        continue
      }
      if (!canFire(aim.offset, tick * tickMs, player.shot?.at, player.shot)) {
        continue
      }
      player.aim = undefined
      release(player, aim)
    }
  }

  function applyHit(source: number, shot: Shot) {
    const player = shot.hit === undefined ? undefined : byId.get(shot.hit)
    if (!player?.hp || player.casino) {
      return
    }
    if (source > 0) {
      fighting(source, shot.from)
      fighting(player.id, player.position)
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
    table.advance(tick * tickMs)
    wheel.advance(tick * tickMs)
    fortune.advance(tick * tickMs)
    const { finale } = round
    if (finale && tick === finale.impact) {
      for (const player of players.values()) {
        eliminate(player, finale.restart)
      }
    }
    advanceStreet()
    history.record(tick, liveTargets())
  }

  function advanceStreet() {
    const { finale } = round
    down = crowd.down(tick * tickMs)
    positions = pedestrianPositions(tick * tickMs, reactions.concat(witnesses))
    for (const player of players.values()) {
      move(player)
    }
    if (finale && tick === finale.restart) {
      fights.clear()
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
    makeSpace()
    reactions = crowd.street(tick * tickMs, nav, streetCount)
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

  function casinoView(viewer: Walker) {
    if (!viewer.casino) {
      return {}
    }
    const guests: NonNullable<Snapshot['guests']> = []
    for (const other of players.values()) {
      if (other === viewer || !other.casino) {
        continue
      }
      const guest: (typeof guests)[number] = [other.id, other.casino]
      if (other.seat !== undefined) {
        guest.push(other.seat)
      }
      const chair = table.chair(other.id)
      if (chair) {
        guest[3] = chair
      }
      guests.push(guest)
    }
    return {
      casino: viewer.casino,
      fortune: fortune.view(viewer.id, tick * tickMs),
      roulette: wheel.view(viewer.id, tick * tickMs),
      blackjack: table.view(viewer.id, viewer.casino, tick * tickMs),
      guests,
      ...(viewer.seat === undefined ? {} : { seat: viewer.seat }),
    }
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
        other.casino ||
        viewer.casino ||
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
      ...casinoView(viewer),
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
