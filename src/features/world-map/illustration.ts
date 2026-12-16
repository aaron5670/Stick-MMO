import type Phaser from 'phaser'
import type { Activity } from '../../core/city/activities.ts'
import { activities } from '../../core/city/activities.ts'
import { distance } from '../../core/city/navigation.ts'
import type { Reaction } from '../../core/city/pedestrians.ts'
import { pedestrianPositions, sprintMs } from '../../core/city/pedestrians.ts'
import type { Pose } from '../../core/city/pistol.ts'
import { handHeight, reach } from '../../core/city/pistol.ts'
import type { Point } from '../../core/city/rift-city.ts'
import { depth, fountain, people, spillway } from '../../core/city/rift-city.ts'
import type { Stop } from '../../core/city/routines.ts'
import type { Travel } from '../../core/city/travel.ts'
import { approach } from '../../core/city/travel.ts'
import type { Witness } from '../../core/city/witnesses.ts'
import type { Neighbour, PaintPistol, StreetFrame } from '../../core/protocol.ts'
import { defeated, tickMs } from '../../core/protocol.ts'
import { dust, outfit, question, speech } from './art/accessories.ts'
import { gestureFor } from './greetings.ts'

type Ink = Phaser.GameObjects.Graphics
const charcoal = 0x10_0f_14
const ivory = 0xff_f8_d3
const mint = 0x2d_ff_b1
const cyan = 0x42_eb_ff

function disc(g: Ink, x: number, y: number, r: number, colour: number) {
  g.fillStyle(colour).fillCircle(x, y, r)
  g.lineStyle(1.7, charcoal).strokeCircle(x, y, r)
}

function aimArms(g: Ink, pose: Pose, lean: number, y: number, ink: number) {
  const { kick = 0 } = pose
  const angle = pose.aim ?? pose.angle ?? 0
  const lift = pose.aim === undefined ? (pose.lift ?? 0) : 1
  const tilt = Math.atan2(Math.sin(angle), Math.abs(Math.cos(angle))) * lift + 0.18 * (1 - lift) - kick * 0.32
  const hand = reach - 10 - kick * 1.5
  const x = Math.cos(tilt) * hand
  const wrist = -handHeight + Math.sin(tilt) * hand
  g.lineStyle(2.6, ink)
    .beginPath()
    .moveTo(lean, y + 6)
    .lineTo(x * 0.45 - 2, wrist + 5)
    .lineTo(x + 1, wrist + 1)
    .moveTo(lean, y + 5)
    .lineTo(x * 0.6, wrist + 2)
    .lineTo(x, wrist)
    .strokePath()
  g.save().translateCanvas(x, wrist).rotateCanvas(tilt)
  g.fillStyle(charcoal)
    .fillRect(-2, -3, 12, 5)
    .fillRect(-2, 1, 4, 5)
    .fillStyle(0x67_71_8a)
    .fillRect(-1, -2, 10, 3)
    .fillRect(-1, 2, 2, 3)
    .fillStyle(0xdc_e9_f7)
    .fillRect(-1, -2, 10, 1)
    .fillStyle(0xff_b4_33)
    .fillRect(6, -3, 2, 1)
  g.restore()
}

function playerMarker(g: Ink, y: number, angle = 0) {
  g.lineStyle(4, charcoal, 0.42).strokeEllipse(0, 0, 35, 13)
  g.lineStyle(2.4, ivory).strokeEllipse(0, 0, 35, 13)
  // Keep the marker clear as the pistol passes above the head.
  const tip = y - 13 - Math.max(0, -Math.sin(angle) - 0.8) * 40
  g.fillStyle(cyan).fillTriangle(-6, tip - 6, 6, tip - 6, 0, tip)
  g.lineStyle(1.4, charcoal).strokeTriangle(-6, tip - 6, 6, tip - 6, 0, tip)
}

function limbs(
  g: Ink,
  lean: number,
  y: number,
  swing: number,
  brace: number,
  running: boolean,
  armed: boolean,
  gesture: number
) {
  for (const side of [-1, 1]) {
    const stride = side * swing
    if (running) {
      g.moveTo(0, -14)
        .lineTo(2 + stride * 6, -8)
        .lineTo(stride * 11, -2 - Math.max(0, -stride) * 5)
      if (armed) {
        continue
      }
      g.moveTo(lean, y + 6)
        .lineTo(2 - stride * 7, y + 11)
        .lineTo(4 - stride * 10, y + 6 + stride * 2)
      continue
    }
    const arm = side * 6 - stride * 3
    const lift = side > 0 ? gesture : 0
    g.moveTo(0, -14)
      .lineTo(side * 2 + stride * 3 + brace * 2, -7)
      .lineTo(side * (5 + brace * 4) + stride * 4, -Math.max(0, stride) * 3)
    if (armed) {
      continue
    }
    g.moveTo(lean, y + 5)
      .lineTo(arm * 0.7 + lift * 3, y + 11 - lift * 4)
      .lineTo(arm + lean + lift * 6, y + 18 - Math.abs(stride) * 3 - lift * 17)
  }
}

// Keep the feet on the pavement. Swing opposite arms and legs, with a small
// vertical rebound at each passing pose. The gait is driven by distance travelled.
function figure(
  g: Ink,
  colour: number,
  phase: number,
  walking: boolean,
  pose: Pose = {},
  role: 'hero' | 'player' | 'pedestrian' | 'running' = 'pedestrian',
  gesture = 0
) {
  const hero = role === 'hero'
  const ink = pose.flash ? 0xff_ff_ff : charcoal
  const running = role === 'running'
  const armed = hero || role === 'player' || pose.aim !== undefined
  const angle = pose.aim ?? pose.angle
  const sign = angle === undefined ? g.scaleX : Math.sign(Math.cos(angle))
  if (!walking && angle !== undefined) {
    g.scaleX = sign
  }
  const kick = pose.kick ?? 0
  const brace = walking ? 0 : (pose.lift ?? 0)
  const swing = walking ? Math.sin(phase) : 0
  const y = -29 + gesture + brace + (walking ? Math.abs(swing) * 2 : Math.sin(phase) * 0.65)
  const flip = sign * g.scaleX
  const posture = running ? 5 : 2
  const lean = gesture * 1.6 + (walking ? posture : brace) - kick * 3 * flip + (pose.stagger ?? 0) * g.scaleX
  g.clear().fillStyle(0x26_14_24, 0.26).fillEllipse(3, 0, 23, 6)
  if (hero) {
    playerMarker(g, y, angle)
  }
  g.lineStyle(hero ? 2.8 : 2.1, ink)
    .beginPath()
    .moveTo(lean, y)
    .lineTo(0, -14)
  limbs(g, lean, y, swing, brace, running, armed, gesture)
  g.strokePath()
  if (armed) {
    // Only mirror the arms. The gait and body lean still follow travel.
    g.save().scaleCanvas(flip, 1)
    aimArms(g, pose, lean * flip, y, ink)
    g.restore()
  }
  disc(g, lean, y, hero ? 7.8 : 6.5, pose.flash ? ink : colour)
  g.fillStyle(0xff_ff_ff, 0.38).fillEllipse(lean - 2.4, y - 3, 3, 1.8)
  return { lean, y }
}

function sprinting(reaction: Reaction | undefined, age: number, moved: number, witness?: Witness) {
  if (witness) {
    return witness.action === 'flee' && moved > 0
  }
  if (reaction?.escape) {
    return age >= 150 && age < sprintMs
  }
  return reaction?.feet && reaction.angle !== undefined && moved > 0
}

function pedestrian(scene: Phaser.Scene, trip: Point[], i: number) {
  const g = scene.add.graphics()
  const look = outfit(i)
  let alert: Phaser.GameObjects.Image | undefined
  let [position] = trip
  let facing = 1
  let phase = i
  function showAlert(age: number, fleeing: boolean) {
    if (age >= 60 && age < 900) {
      alert ??= scene.add.image(0, 0, 'pedestrian-alert').setScale(0.7)
      alert
        .setFrame(Math.floor((age - 60) / 40))
        // A runner can cross the damage number. Keep the alert beside their head.
        .setPosition(Math.round(position[0]) - 17, Math.round(position[1]) - (fleeing ? 37 : 53))
        .setDepth(position[1] + 4)
        .setVisible(true)
    }
  }
  function draw(
    ms: number,
    moved: number,
    pose?: Pose,
    reaction?: Reaction,
    activity?: Activity,
    witness?: Witness
  ) {
    const age = reaction ? ms - reaction.at : -1
    const searching = reaction?.searchAt
    const running = sprinting(reaction, age, moved, witness)
    if (searching !== undefined && !moved) {
      g.scaleX = Math.cos((ms - searching) / 305) > 0 ? 1 : -1
    }
    const gesture = gestureFor(g, activity)
    const model = reaction?.angle === undefined ? pose : { ...pose, aim: reaction.angle }
    const { lean, y } = figure(
      g,
      look.colour,
      phase,
      moved > 0,
      model,
      running ? 'running' : 'pedestrian',
      gesture
    )
    g.save().translateCanvas(lean, y)
    look.wear(g)
    g.restore()
    if (running) {
      dust(g, phase)
    }
    if (activity?.kind === 'talk') {
      speech(g, activity.turn, !!activity.reply, look.wear)
    } else if (searching !== undefined) {
      question(g, ms - searching)
    } else if (!reaction?.returning) {
      showAlert(age, !!reaction?.escape)
    }
  }
  return (
    next: Point,
    dt: number,
    ms: number,
    pose?: Pose,
    reaction?: Reaction,
    activity?: Activity,
    witness?: Witness
  ) => {
    alert?.setVisible(false)
    const moved = distance(position, next)
    phase += moved ? moved * 0.21 : dt * 2
    if (next[0] !== position[0]) {
      facing = next[0] > position[0] ? 1 : -1
    }
    g.scaleX = witness?.facing && (!moved || witness.action === 'flee') ? witness.facing : facing
    position = next
    const camera = scene.cameras.main
    if (
      pose?.hidden ||
      Math.abs(position[0] - camera.midPoint.x) > camera.displayWidth / 2 + 20 ||
      Math.abs(position[1] - camera.midPoint.y) > camera.displayHeight / 2 + 72
    ) {
      g.setVisible(false)
      return
    }
    g.setVisible(true)
      .setPosition(...position)
      .setDepth(depth(position))
    draw(ms, moved, pose, reaction, activity, witness)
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
    [spillway[0] + 14, spillway[1] + 144],
  ]) {
    scene.add
      .particles(x, y, dot, {
        frequency: 70,
        maxAliveParticles: 12,
        speedX: { min: -17, max: 17 },
        speedY: { min: -48, max: -18 },
        gravityY: 120,
        lifespan: 570,
        scale: { start: y > 800 ? 1.6 : 0.45, end: 0 },
        alpha: { start: 0.9, end: 0 },
      })
      .setDepth(depth([x, y]) + 55)
  }
  scene.add
    .particles(spillway[0] + 12, spillway[1] + 15, dot, {
      frequency: 48,
      maxAliveParticles: 16,
      speedY: 140,
      gravityY: 200,
      lifespan: 570,
      x: { min: -5, max: 5 },
      scale: { start: 0.5, end: 0.15 },
      alpha: 0.8,
    })
    .setDepth(1100)
}

export function paintCity(scene: Phaser.Scene, travel: Travel, pistol: PaintPistol) {
  const trail = scene.add.graphics()
  const hero = scene.add.graphics()
  const echo = scene.add.graphics().setDepth(1400)
  const cabin = scene.add.graphics().setDepth(1000)
  const stops = new Map<number, Stop>()
  const crowd = people.map((trip, i) => pedestrian(scene, trip, i))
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
  let last = travel.feet
  let idle = 0
  return (dt: number, obscured: boolean, view: StreetFrame) => {
    idle += dt
    const ms = view.tick * tickMs
    const rows = view.witnesses?.length ? [...(view.reactions ?? []), ...view.witnesses] : view.reactions
    const positions = pedestrianPositions(ms, rows, stops)
    const unavailable = [...(view.down ?? []), ...(rows ?? []).filter(r=>!('ambientUntil' in r && r.ambientUntil)).map(({ id }) => id)]
    const social = activities(ms, positions, stops, travel.nav.clear, unavailable)
    const poses = pistol(travel, view, positions)
    for (const [i, person] of crowd.entries()) {
      person(
        positions[i],
        dt,
        ms,
        poses.get(-i - 1),
        view.reactions?.find(({ id, ambientUntil }) => id === -i - 1 && ambientUntil === undefined),
        social.get(-i - 1),
        view.witnesses?.find(({ id }) => id === -i - 1)
      )
    }
    const { feet, stride, riding, path } = travel
    const passenger = players(view.nearby, idle, poses)
    const moving = distance(last, feet) > 0
    const visible = !(riding || defeated(view.tick, view.respawnTick))
    hero
      .setVisible(visible)
      .setPosition(...feet)
      .setDepth(depth(feet) + 1)
    if (feet[0] !== last[0]) {
      hero.scaleX = feet[0] > last[0] ? 1 : -1
    }
    figure(hero, 0x06_8d_ff, moving ? stride * 0.2 : idle * 2, moving, poses.get(0), 'hero')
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
  }
}
