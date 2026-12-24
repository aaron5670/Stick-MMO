import type Phaser from 'phaser'
import type { Actor } from './acting.ts'
import { ease, keys } from './gestures.ts'

type Ink = Phaser.GameObjects.Graphics
const sides = [-1, 1]
export function advance(a: Actor, dx: number, dy: number, dt: number, run: boolean, search: boolean) {
  const distance = Math.hypot(dx, dy)
  a.run = run
  const step = search ? 5 : a.style[0]
  if (distance > 0) {
    a.dx = Math.abs(dx) / distance
    a.dy = dy / distance
    // Shorten the stride before computing cadence. A full side-on
    // running stride would nearly double leg length on vertical routes.
    a.step = Math.min(run ? 10 : step, 4.5 / Math.max(0.01, Math.abs(a.dy)))
    a.cycle = (a.cycle + distance / (4 * a.step)) % 1
  }
  a.walk = Math.max(0, Math.min(1, a.walk + (distance ? 1 : -1) * dt * 8))
}

// Half a cycle in contact, moving backwards by exactly the distance
// travelled. Project the stride on the street, including vertical paths.
function foot(a: Actor, side: number) {
  const phase = (a.cycle + (side < 0 ? 0.5 : 0)) % 1
  const swing = Math.max(0, phase * 2 - 1)
  const along = a.step * (phase < 0.5 ? 1 - phase * 4 : 2 * ease(swing) - 1)
  const lift = Math.sin(swing * Math.PI) * (a.run ? 6 : 3.6) * (1 - 0.45 * Math.abs(a.dy))
  a.x = side * (5 - a.walk * 3) + along * a.dx * a.walk
  a.y = (along * a.dy - lift) * a.walk
  if (side > 0 && a.gesture === 'tap') {
    a.y -= Math.abs(a.beat) * 3
  }
}

export function posture(a: Actor) {
  const phase = a.cycle * Math.PI * 2
  const bounce = Math.cos(phase * 2)
  a.lean += a.walk * (a.run ? 5 : a.style[2])
  a.dip += a.walk * (1 + bounce) * (a.run ? 1.35 : a.style[3] / 2)
  a.flutter = a.walk * Math.sin(phase * 2 - 0.65)
  a.tilt += a.flutter * 4
}

function arm(a: Actor, side: number, g: Ink, lean: number, y: number) {
  const stride = -side * Math.cos(2 * Math.PI * a.cycle) * a.walk
  const bend = a.run ? 72 : a.style[4]
  const swing = stride * (a.run ? 66 : a.style[1])
  let upper = 27 - a.walk * 13 + side * (swing - bend * a.walk * 0.44)
  let lower = 9 + side * (swing + bend * a.walk * 0.56)
  const { gesture, weight, beat } = a
  if (gesture) {
    const k = keys[gesture]
    const w = gesture === 'fear' && a.run ? weight * 0.44 : weight
    upper += (k[side < 0 ? 3 : 5] - upper) * w
    lower += (k[side < 0 ? 4 : 6] - lower) * w
    if (side > 0 && (gesture === 'wave' || gesture === 'goodbye')) {
      lower += beat * 20
    }
    if (gesture === 'talk' || gesture === 'excited') {
      upper += side * beat * 14
    }
    if (gesture === 'scratch' || gesture === 'adjust') {
      lower += beat * 11
    }
  }
  drawArm(a, g, side, lean, y + 7 + stride * 0.65, upper, lower, y)
}

function drawArm(
  a: Actor,
  g: Ink,
  side: number,
  lean: number,
  shoulder: number,
  upper: number,
  lower: number,
  y: number
) {
  const rad = (side * Math.PI) / 180
  const root = lean * (1 - (shoulder - y) / Math.max(7, -14 - y))
  const elbow = root + Math.sin(upper * rad) * 7.8
  const height = shoulder + Math.cos(upper * rad) * 7.8
  g.moveTo(root, shoulder).lineTo(elbow, height)
  // Avoid the long Canvas miter on arms folded tightly across the chest.
  if (Math.abs(upper - lower) > 125) {
    g.moveTo(elbow - Math.sin(lower * rad) * 0.8, height - Math.cos(lower * rad) * 0.8)
  }
  a.wristX = elbow + Math.sin(lower * rad) * 7
  a.wristY = height + Math.cos(lower * rad) * 7
  g.lineTo(a.wristX, a.wristY)
}

export function limbs(g: Ink, a: Actor, lean: number, y: number, armed: boolean) {
  for (const side of sides) {
    foot(a, side)
    const bend = 1 + Math.max(0, -a.y) * 0.42
    g.moveTo(0, -14)
      .lineTo(a.x * 0.5 + bend, -7 + a.y * 0.5)
      .lineTo(a.x, a.y)
    if (!armed) {
      arm(a, side, g, lean, y)
    }
  }
}
