import type Phaser from 'phaser'
import type { Activity } from '../../core/city/activities.ts'
import { activities, unavailableIds } from '../../core/city/activities.ts'
import { wheel } from '../../core/city/districts.ts'
import { distance } from '../../core/city/navigation.ts'
import type { Reaction } from '../../core/city/pedestrians.ts'
import { pedestrianPositions, sprintMs } from '../../core/city/pedestrians.ts'
import type { Pose } from '../../core/city/pistol.ts'
import type { Point } from '../../core/city/rift-city.ts'
import { bounds, depth, fountain, people, spillway } from '../../core/city/rift-city.ts'
import type { Stop } from '../../core/city/routines.ts'
import type { Travel } from '../../core/city/travel.ts'
import { approach } from '../../core/city/travel.ts'
import type { Witness } from '../../core/city/witnesses.ts'
import type { Footsteps, Neighbour, PaintPistol, StreetFrame } from '../../core/protocol.ts'
import { defeated, tickMs } from '../../core/protocol.ts'
import { accent } from './animation/accents.ts'
import type { Cue } from './animation/acting.ts'
import { act, actor, trackReaction } from './animation/acting.ts'
import { disc, figure } from './animation/figure.ts'
import { advance, posture } from './animation/gait.ts'
import { streetLine } from './animation/street-lines.ts'
import { dress, dust, outfit, props, question, speech } from './art/accessories.ts'

type Ink = Phaser.GameObjects.Graphics
const charcoal = 0x10_0f_14
const ivory = 0xff_f8_d3
const mint = 0x2d_ff_b1
const cyan = 0x42_eb_ff

// Props may follow a live pedestrian only while the normal walk owns their pose.
function canPerform(pose?: Pose, reaction?: Reaction, witness?: Witness, activity?: Activity) {
  return !(pose?.hidden || pose?.stagger !== undefined || reaction || witness || activity?.kind === 'talk')
}

function canAccent(ms: number, r?: Reaction) {
  return !r || (r.searchAt === undefined && ms - r.at >= 900)
}
function sprinting(reaction: Reaction | undefined, ms: number, moved: boolean, witness?: Witness) {
  if (witness) {
    return witness.action === 'flee' && moved
  }
  if (!reaction) {
    return false
  }
  if (reaction.escape) {
    const age = ms - reaction.at
    return age >= 150 && age < sprintMs
  }
  return !!reaction.feet && reaction.angle !== undefined && moved
}

function pedestrian(scene: Phaser.Scene, trip: Point[], i: number) {
  const g = scene.add.graphics()
  const look = outfit(i)
  let alertIcon: Phaser.GameObjects.Image | undefined
  let [position] = trip
  const a = actor(i)
  const say = streetLine(scene)
  let facing = 1
  function showAlert(age: number, fleeing: boolean) {
    if (age >= 60 && age < 900) {
      alertIcon ??= scene.add.image(0, 0, 'pedestrian-alert').setScale(0.7)
      alertIcon
        .setFrame(Math.floor((age - 60) / 40))
        // A runner can cross the damage number. Keep the alert beside their head.
        .setPosition(Math.round(position[0]) - 17, Math.round(position[1]) - (fleeing ? 37 : 53))
        .setDepth(position[1] + 4)
        .setVisible(true)
    }
  }
  function draw(
    ms: number,
    pose?: Pose,
    reaction?: Reaction,
    activity?: Activity,
    stop?: Stop,
    cue?: Cue,
    witness?: Witness,
    clear = true
  ) {
    const searching = reaction?.searchAt
    const hit = pose?.stagger !== undefined
    const social = hit ? undefined : activity
    if (hit) {
      act(a, ms, reaction)
    } else {
      act(a, ms, reaction, social, stop, cue, witness)
    }
    posture(a)
    g.scaleX = a.facing || facing
    if (searching !== undefined && !a.walk) {
      g.scaleX = Math.cos((ms - searching) / 305) > 0 ? 1 : -1
    }
    const model = reaction?.angle === undefined ? pose : { ...pose, aim: reaction.angle }
    const { lean, y } = figure(g, look.colour, 0, a.walk > 0, model, a)
    dress(g, look, lean, y, a.tilt, a.flutter)
    if (!(hit || reaction)) {
      props(g, a, lean, y, facing)
    }
    if (a.run) {
      dust(g, a.cycle * 2 * Math.PI)
    }
    if (clear && !hit && canAccent(ms, reaction)) {
      accent(g, a, lean, y)
    }
    feedback(ms, social, reaction)
  }
  function feedback(ms: number, social?: Activity, reaction?: Reaction) {
    if (social && a.speaking) {
      speech(g, social.turn, !!social.reply, look.wear)
    } else if (reaction?.searchAt !== undefined) {
      question(g, ms - reaction.searchAt)
    } else if (reaction && !reaction.returning) {
      showAlert(ms - reaction.at, !!reaction.escape)
    }
  }
  return (
    next: Point,
    dt: number,
    ms: number,
    hero: Point,
    pose?: Pose,
    row?: Reaction,
    activity?: Activity,
    stop?: Stop,
    cue?: Cue,
    witness?: Witness
  ) => {
    alertIcon?.setVisible(false)
    const interrupted = pose?.hidden || pose?.stagger !== undefined
    const line = say(ms, next, interrupted ? undefined : row)
    const reaction = row?.ambientUntil === undefined ? row : undefined
    if (interrupted) {
      a.interrupted = ms
    }
    const dx = next[0] - position[0],
      dy = next[1] - position[1]
    if (next[0] !== position[0]) {
      facing = dx > 0 ? 1 : -1
    }
    position = next
    const camera = scene.cameras.main
    if (
      pose?.hidden ||
      Math.abs(position[0] - camera.midPoint.x) > camera.displayWidth / 2 + 40 ||
      Math.abs(position[1] - camera.midPoint.y) > camera.displayHeight / 2 + 72
    ) {
      trackReaction(a, ms, reaction)
      g.setVisible(false)
      return
    }
    g.setVisible(true)
      .setPosition(...position)
      .setDepth(depth(position))
    advance(
      a,
      dx,
      dy,
      dt,
      sprinting(reaction, ms, dx !== 0 || dy !== 0, witness),
      reaction?.searchAt !== undefined
    )
    draw(
      ms,
      pose,
      reaction,
      activity,
      stop,
      line ?? cue,
      witness,
      Math.abs(hero[0] - next[0]) > 36 || Math.abs(hero[1] - next[1]) > 48
    )
  }
}

function drawWalker(player: { g: Ink; phase: number }, x: number, y: number, idle: number, pose?: Pose) {
  const { g } = player
  const moved = Math.hypot(x - g.x, y - g.y)
  player.phase += moved * 0.2
  if (x !== g.x) {
    g.scaleX = x > g.x ? 1 : -1
  }
  g.setPosition(x, y).setDepth(y + 0.5)
  figure(g, mint, moved ? player.phase : idle * 2, moved > 0, pose, 'player')
  g.lineStyle(3, charcoal, 0.65).strokeEllipse(0, 0, 29, 10)
  g.lineStyle(1.6, mint).strokeEllipse(0, 0, 29, 10)
}

function otherPlayers(scene: Phaser.Scene) {
  const figures = new Map<number, { g: Ink; phase: number }>()
  return (nearby: Map<number, Neighbour> | undefined, idle: number, poses: Map<number, Pose>) => {
    for (const [id, player] of figures) {
      if (!nearby?.has(id)) {
        player.g.destroy()
        figures.delete(id)
      }
    }
    let passenger = false
    for (const [id, x, y, riding] of nearby?.values() ?? []) {
      let player = figures.get(id)
      if (!player) {
        player = { g: scene.add.graphics().setPosition(x, y), phase: 0 }
        figures.set(id, player)
      }
      const { g } = player
      g.setVisible(!riding)
      if (riding) {
        passenger = true
        continue
      }
      drawWalker(player, x, y, idle, poses.get(id))
    }
    return passenger
  }
}

function gondola(g: Ink, occupied: boolean, passenger: boolean) {
  g.clear().lineStyle(4, charcoal).lineBetween(0, -6, 0, 15)
  g.fillStyle(charcoal).fillRoundedRect(-10, -8, 20, 7, 3)
  g.fillStyle(0xff_bf_14).fillRoundedRect(-24, 11, 48, 35, 7)
  g.lineStyle(2, charcoal).strokeRoundedRect(-24, 11, 48, 35, 7)
  for (const x of [-20, -6, 8]) {
    g.fillStyle(0x14_28_3c).fillRoundedRect(x, 16, 12, 19, 2)
    g.fillStyle(0x66_9a_ba).fillTriangle(x, 16, x + 11, 16, x, 29)
  }
  g.fillStyle(0xe4_7a_09).fillRect(-20, 40, 40, 4)
  if (passenger) {
    disc(g, -14, 25, 5, mint)
  }
  if (occupied) {
    disc(g, 0, 25, 6, 0x08_8b_ff)
  }
}

function routeLine(g: Ink, feet: Point, path: Point[]) {
  g.clear()
  const end = path.at(-1)
  if (!end) {
    return
  }
  let last = feet
  let offset = 0
  for (const next of path) {
    const length = distance(last, next)
    while (offset < length) {
      const p = approach(last, next, offset)
      g.fillStyle(charcoal, 0.6).fillCircle(...p, 3.8)
      g.fillStyle(ivory).fillCircle(...p, 2.4)
      offset += 13
    }
    offset -= length
    last = next
  }
  g.lineStyle(5, charcoal, 0.65).strokeEllipse(...end, 24, 11)
  g.lineStyle(3, cyan).strokeEllipse(...end, 24, 11)
}

function water(scene: Phaser.Scene) {
  const dot = 'rift-spray'
  if (!scene.textures.exists(dot)) {
    const texture = scene.textures.createCanvas(dot, 10, 10)
    if (!texture) {
      throw new Error('Cannot create spray texture')
    }
    const ctx = texture.context
    ctx.fillStyle = '#edffff'
    ctx.beginPath()
    ctx.arc(5, 5, 4, 0, Math.PI * 2)
    ctx.fill()
    texture.refresh()
  }
  for (const [x, y] of [
    [fountain[0] - 47, fountain[1]],
    [fountain[0] + 47, fountain[1]],
    [fountain[0], fountain[1] + 16],
    [wheel[0] - 47, wheel[1]],
    [wheel[0] + 47, wheel[1]],
    [wheel[0], wheel[1] + 16],
    [spillway[0] + 14, spillway[1] + 50],
  ]) {
    scene.add
      .particles(x, y, dot, {
        frequency: 70,
        maxAliveParticles: 12,
        speedX: { min: -17, max: 17 },
        speedY: { min: -48, max: -18 },
        gravityY: 120,
        lifespan: 570,
        scale: { start: y === spillway[1] + 50 ? 1.6 : 0.45, end: 0 },
        alpha: { start: 0.9, end: 0 },
      })
      .setDepth(depth([x, y]) + 55)
  }
  scene.add
    .particles(spillway[0] + 12, spillway[1] + 15, dot, {
      frequency: 48,
      maxAliveParticles: 16,
      speedY: 70,
      gravityY: 90,
      lifespan: 570,
      x: { min: -5, max: 5 },
      scale: { start: 0.5, end: 0.15 },
      alpha: 0.8,
    })
    .setDepth(1100)
}

export function paintCity(scene: Phaser.Scene, travel: Travel, pistol: PaintPistol, footsteps?: Footsteps) {
  const trail = scene.add.graphics()
  const hero = scene.add.graphics()
  const echo = scene.add.graphics().setDepth(bounds.height)
  const cabin = scene.add.graphics().setDepth(1000)
  const stops = new Map<number, Stop>()
  const available = new Map<number, Point>()
  const crowd = people.flatMap((trip, i) =>
    trip.length > 1 ? [{ i, person: pedestrian(scene, trip, i) }] : []
  )
  water(scene)
  const pointer = scene.add.graphics().setDepth(1001)
  pointer.fillStyle(cyan).fillTriangle(-6, -4, 6, -4, 0, 2)
  pointer.lineStyle(1.5, charcoal).strokeTriangle(-6, -4, 6, -4, 0, 2)
  scene.tweens.add({
    targets: pointer,
    duration: 740,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
    alpha: 0.48,
  })
  const players = otherPlayers(scene)
  function sampleStreet(ms: number, view: StreetFrame) {
    const rows = view.witnesses?.length ? [...(view.reactions ?? []), ...view.witnesses] : view.reactions
    const positions = pedestrianPositions(ms, rows, stops, view.routineMs)
    const unavailable = unavailableIds(view.down ?? [], rows ?? [])
    const social = activities(ms, positions, stops, travel.nav.clear, unavailable)
    return { positions, social }
  }
  let last = travel.feet
  let idle = 0
  let lastPose: Pose | undefined
  // Finish the stride beyond the street collision edge only after admission.
  function walkIn(progress: number) {
    const step = 18 * progress
    hero.setY(travel.feet[1] - step).setAlpha(1 - progress ** 3)
    hero.scaleX = Math.sign(hero.scaleX) * (1 - 0.24 * progress)
    hero.scaleY = Math.abs(hero.scaleX)
    figure(hero, 0x06_8d_ff, (travel.stride + step) * 0.2, true, lastPose, 'player')
  }
  function paint(dt: number, obscured: boolean, view: StreetFrame, cues?: ReadonlyMap<number, Cue>) {
    idle += dt
    const ms = view.tick * tickMs
    const { positions, social } = sampleStreet(ms, view)
    const poses = pistol(travel, view, positions)
    footsteps?.(travel, view, positions)
    available.clear()
    for (const { i, person } of crowd) {
      const id = -i - 1
      const pose = poses.get(id)
      const reaction = view.reactions?.find((row) => row.id === id)
      const witness = view.witnesses?.find((row) => row.id === id)
      if (canPerform(pose, reaction, witness, social.get(id))) {
        available.set(id, positions[i])
      }
      person(
        positions[i],
        dt,
        ms,
        travel.feet,
        pose,
        reaction,
        social.get(id),
        stops.get(id),
        cues?.get(id),
        witness
      )
    }
    const { feet, stride, riding, path } = travel
    const passenger = players(view.nearby, idle, poses)
    const moving = distance(last, feet) > 0
    const visible = !(
      riding ||
      (view.finale && view.tick >= view.finale.impact) ||
      defeated(view.tick, view.respawnTick)
    )
    hero
      .setAlpha(1)
      .setScale(Math.sign(hero.scaleX), 1)
      .setVisible(visible)
      .setPosition(...feet)
      .setDepth(depth(feet) + 1)
    if (feet[0] !== last[0]) {
      hero.scaleX = feet[0] > last[0] ? 1 : -1
    }
    lastPose = poses.get(0)
    figure(hero, 0x06_8d_ff, moving ? stride * 0.2 : idle * 2, moving, lastPose, 'hero')
    echo.setVisible(obscured && visible)
    if (echo.visible) {
      echo.setPosition(...feet).setAlpha(0.76)
      echo.scaleX = hero.scaleX
      figure(echo, 0x06_8d_ff, moving ? stride * 0.2 : idle * 2, moving, poses.get(0), 'hero')
    }
    last = feet
    cabin.setPosition(...travel.cabin)
    gondola(cabin, riding, passenger)
    pointer.setVisible(riding).setPosition(cabin.x, cabin.y - 16)
    routeLine(trail, feet, path)
    return { fired: lastPose?.kick !== undefined, available }
  }
  return { paint, walkIn }
}
