import type Phaser from 'phaser'
import { gangOf } from '../../../core/city/gangs.ts'

import type { Actor } from '../animation/acting.ts'

type Ink = Phaser.GameObjects.Graphics
const outline = 0x10_0f_19
const fabric = 0x30_31_42
const gold = 0xff_d3_22
const cream = 0xff_f2_d8

// All coordinates are relative to the centre of the moving head.
function headphones(g: Ink) {
  g.lineStyle(2, outline)
    .beginPath()
    .arc(0, -1, 8, Math.PI, 2 * Math.PI)
    .strokePath()
  for (const x of [-7, 7]) {
    g.fillStyle(cream).fillEllipse(x, 0, 5, 8)
    g.lineStyle(1.3, outline).strokeEllipse(x, 0, 5, 8)
    g.fillStyle(fabric).fillEllipse(x, 0, 2.8, 5.4)
  }
}

function bag(g: Ink) {
  g.lineStyle(3.1, outline).lineBetween(-3, 5.8, 3.8, 12.5)
  g.lineStyle(1.4, 0x93_d9_ff).lineBetween(-3, 5.8, 3.8, 12.5)
  g.fillStyle(0x60_b6_f7).fillRoundedRect(0, 10.5, 8, 6, 1.5)
  g.lineStyle(1.3, outline).strokeRoundedRect(0, 10.5, 8, 6, 1.5)
  g.fillStyle(0xcb_ec_ff).fillRect(1, 11.5, 6, 1.5)
  g.fillStyle(outline).fillRect(3, 13, 2, 1.5)
}

function stripes(g: Ink) {
  g.lineStyle(1.65, gold).lineBetween(-3, -3.3, -1.3, -7.5).lineBetween(0.3, -3.3, 2, -7.5)
}

function bandana(g: Ink, flutter = 0) {
  g.fillStyle(outline)
    .fillTriangle(-6, -6, -14, -8 + flutter * 2, -8, -3)
    .fillTriangle(-6, -6, -11, 1, -6, -2)
  g.fillRoundedRect(-8, -9, 16, 8, 3)
  g.fillStyle(fabric).fillRoundedRect(-6.5, -8, 13, 5.5, 2)
  stripes(g)
}

function hat(g: Ink, folded: boolean, mark?: 'slashes' | 'diamond') {
  g.rotateCanvas(folded ? -0.15 : 0.18)
  g.fillStyle(outline).fillRoundedRect(-7.8, -10, 15.6, 10.5, { tl: 7, tr: 7, bl: 1, br: 1 })
  g.fillStyle(fabric).fillRoundedRect(-6.5, -8.7, 13, 7.8, { tl: 6, tr: 6, bl: 0, br: 0 })
  if (folded) {
    g.fillStyle(0x49_4a_5d).fillRoundedRect(-8.5, -3, 17, 4.5, 1.6)
    g.lineStyle(1.3, outline).strokeRoundedRect(-8.5, -3, 17, 4.5, 1.6)
    for (const x of [-6, -3, 0, 3, 6]) {
      g.lineStyle(0.9, fabric).lineBetween(x, -2.4, x, 0.8)
    }
  } else {
    g.fillStyle(outline).fillRoundedRect(-13.5, -1.6, 17, 3.5, 1.6)
    g.fillStyle(0x51_52_66).fillRect(-12, -0.6, 10, 1)
  }
  if (mark === 'slashes') {
    stripes(g)
  } else if (mark === 'diamond') {
    g.fillStyle(0x43_f3_ff).fillTriangle(-3, -5.7, 0, -8.5, 3, -5.7).fillTriangle(-3, -5.7, 0, -3, 3, -5.7)
    g.fillStyle(outline).fillCircle(0, -5.7, 1)
  }
}

function scarf(g: Ink, flutter = 0) {
  g.fillStyle(outline).fillTriangle(-3, 6, -12, 8 + flutter * 2, -6, 11)
  g.fillStyle(0xff_62_46).fillTriangle(-3, 7, -10, 8 + flutter * 1.6, -6, 10)
  g.fillRoundedRect(-6, 5, 12, 4, 2)
  g.lineStyle(1.2, outline).strokeRoundedRect(-6, 5, 12, 4, 2)
}

function hardHat(g: Ink) {
  g.fillStyle(outline).fillRoundedRect(-8, -11, 16, 11, 7).fillRoundedRect(-9, -5, 20, 6, 2)
  g.fillStyle(gold).fillRoundedRect(-6.5, -9.5, 13, 9, 6).fillRoundedRect(-7.5, -3.5, 17, 3, 1)
  g.fillStyle(cream).fillRect(-2, -9, 2, 5)
}

function shades(g: Ink) {
  g.fillStyle(outline)
    .fillRect(-6, -3, 14, 2)
    .fillRoundedRect(-5, -3, 6, 5, 2)
    .fillRoundedRect(2, -3, 6, 5, 2)
  g.fillStyle(0x83_e4_ff).fillRect(-4, -2, 2, 1).fillRect(3, -2, 2, 1)
}

function topHat(g: Ink) {
  g.fillStyle(outline).fillRoundedRect(-6, -14, 12, 10, 2).fillRoundedRect(-9, -6, 18, 3, 1)
  g.fillStyle(gold).fillRect(-5, -9, 10, 2)
}

function visor(g: Ink) {
  g.fillStyle(outline).fillRoundedRect(-8, -6, 20, 5, 2)
  g.fillStyle(0xff_59_98).fillRoundedRect(-7, -5, 18, 3, 1)
}

const uniforms = new Map([
  [-18, { colour: 0xff_85_64, wear: hardHat }],
  [-17, { colour: 0xfa_91_41, wear: hardHat }],
  [-21, { colour: 0xff_b4_52, wear: hardHat }],
  [-34, { colour: 0xff_68_63, wear: shades }],
  [-35, { colour: 0x5e_dd_aa, wear: bag }],
  [-37, { colour: 0xff_d8_48, wear: topHat }],
  [-38, { colour: 0xe9_88_b2, wear: shades }],
  [-39, { colour: 0xcd_86_ff, wear: shades }],
  [-40, { colour: 0xff_72_a5, wear: topHat }],
  [-41, { colour: 0xff_ca_51, wear: scarf }],
  [-42, { colour: 0x75_e9_c4, wear: visor }],
  [-43, { colour: 0xff_c0_51, wear: shades }],
  [-45, { colour: 0x8c_e7_fb, wear: visor }],
  [-46, { colour: 0xff_91_5e, wear: shades }],
])

const looks = [
  { colour: 0xff_a0_27, wear: (g: Ink) => hat(g, true) },
  { colour: 0x4f_e0_ab, wear: headphones },
  { colour: 0xff_d3_22, wear: scarf },
  { colour: 0xcf_87_fe, wear: (g: Ink) => hat(g, false) },
  { colour: 0xff_75_8e, wear: headphones },
  { colour: 0x53_d8_ef, wear: scarf },
  { colour: 0xff_54_4b, wear: bag },
  { colour: 0xff_ae_41, wear: bag },
]

// Each roster starts with a cap and beanie pair. The station walker has
// a tied bandana with the same emblem, visible as the patrols converge.
const crewLooks = {
  'Crosswalk Crew': [
    { colour: 0xc3_70_ff, wear: (g: Ink) => hat(g, false, 'slashes') },
    { colour: 0xff_9f_24, wear: (g: Ink) => hat(g, true, 'slashes') },
    { colour: 0xff_76_51, wear: bandana },
    { colour: 0xff_ca_37, wear: bandana },
    { colour: 0xeb_7c_ff, wear: (g: Ink) => hat(g, true, 'slashes') },
  ],
  'Foundry Crew': [
    { colour: 0xff_61_89, wear: (g: Ink) => hat(g, false, 'diamond') },
    { colour: 0x7f_e6_47, wear: (g: Ink) => hat(g, true, 'diamond') },
    { colour: 0x43_f3_ff, wear: (g: Ink) => hat(g, false, 'diamond') },
  ],
}

export function outfit(index: number) {
  const id = -index - 1
  const gang = gangOf(id)
  if (gang) {
    const choices = crewLooks[gang.name]
    return choices[gang.members.indexOf(id) % choices.length]
  }
  if (id <= -47 && id >= -50) {
    return { colour: 0xff_b4_52, wear: bag }
  }
  return uniforms.get(id) ?? looks[index % looks.length]
}

export function dust(g: Ink, phase: number) {
  for (const offset of [0, 0.5]) {
    const t = (phase / (2 * Math.PI) + offset) % 1
    const x = -6 - t * 14
    const y = -1 - t * 5
    g.fillStyle(cream, 1 - t).fillCircle(x, y, 1.4 + t * 2)
    g.lineStyle(0.8, outline, 0.6 * (1 - t)).strokeCircle(x, y, 1.4 + t * 2)
  }
}

// Chunky white question mark with a cyan underside. Draw in world space so
// the glyph never flips when a searching walker turns.
export function question(g: Ink, age: number) {
  const lift = Math.sin(Math.min(1, age / 220) * Math.PI) * 4
  const y = Math.round(-56 - lift - Math.sin(age / 185))
  g.save().scaleCanvas(g.scaleX, 1).translateCanvas(0, y)
  g.fillStyle(outline)
    .fillRect(-4, 0, 8, 6)
    .fillRect(-6, 2, 12, 5)
    .fillRect(0, 6, 5, 3)
    .fillRect(-2.5, 7, 5, 5)
    .fillRect(-2.5, 12.5, 5, 5)
  g.fillStyle(0x54_e6_ff).fillRect(-1, 13.8, 2, 2.4).fillRect(-1, 7, 2, 3.5)
  g.fillStyle(0xff_ff_ff)
    .fillRect(-2.5, 1.5, 5, 2.5)
    .fillRect(-4.5, 3, 2.5, 2.5)
    .fillRect(2, 3, 2.5, 3)
    .fillRect(0, 5, 3.5, 2.5)
    .fillRect(-1, 7, 2, 2)
    .fillRect(-1, 13.8, 2, 1.4)
  g.restore()
}

// A speaker's three bouncing dots give way to a smile or a musical reply.
// The balloon springs in and tucks away before the other walker answers.
export function speech(g: Ink, turn: number, reply: boolean, wear: (ink: Ink) => void) {
  const scale = Math.min(1, turn * 6, (1 - turn) * 6)
  if (scale <= 0) {
    return
  }
  const bounce = Math.sin(Math.min(1, turn * 3) * Math.PI)
  g.save()
    .translateCanvas(6, Math.round(-53 - 2 * bounce))
    .scaleCanvas(scale, scale)
  g.fillStyle(outline).fillRoundedRect(-13, -9, 26, 18, 6).fillTriangle(-7, 7, 2, 7, -6, 13)
  g.fillStyle(0x9b_dc_f3).fillRoundedRect(-11.5, -7.5, 23, 15, 4.5).fillTriangle(-5.5, 6, 0, 6, -5, 10)
  g.fillStyle(0xff_fd_f1).fillRoundedRect(-11.5, -7.5, 23, 13.3, 4)
  if (reply && wear === headphones) {
    g.save().scaleCanvas(g.scaleX, 1)
    g.lineStyle(2, 0x19_46_68)
      .beginPath()
      .moveTo(-3, 2)
      .lineTo(-3, -4)
      .lineTo(5, -6)
      .lineTo(5, 1)
      .strokePath()
    g.fillStyle(0x04_90_ab).fillEllipse(-5, 3, 6, 4.5).fillEllipse(3, 1.5, 6, 4.5)
    g.restore()
  } else if (reply) {
    g.fillStyle(0xff_c7_3d).fillCircle(0, -0.6, 6.1)
    g.fillStyle(outline).fillRect(-3, -3, 1.5, 2.4).fillRect(1.5, -3, 1.5, 2.4)
    g.lineStyle(1.3, outline)
      .beginPath()
      .arc(0, -0.3, 3, 0.35, Math.PI - 0.35)
      .strokePath()
  } else {
    for (const i of [-1, 0, 1]) {
      const lift = Math.max(0, Math.sin((turn * 3 - i * 0.36) * Math.PI))
      g.fillStyle(0x19_46_68).fillCircle(i * 5.8, 0.5 - lift * 2.7, 1.9)
    }
  }
  g.restore()
}

// Hats turn with the head. Hang the strap and knot from the shoulder,
// rotating around their attachment instead of the centre of the face.
export function dress(
  g: Ink,
  look: ReturnType<typeof outfit>,
  lean: number,
  y: number,
  tilt: number,
  flutter: number
) {
  g.save().translateCanvas(lean, y)
  if (look.wear === bag || look.wear === scarf) {
    g.translateCanvas(-lean * 0.32, 6)
      .rotateCanvas(lean * 0.046 + flutter * 0.09)
      .translateCanvas(0, -6)
  } else {
    g.rotateCanvas((tilt * Math.PI) / 180)
  }
  look.wear(g, flutter)
  g.restore()
}

// The south courier brings flowers to the chapel and carries rings back.
export function props(g: Ink, a: Actor, lean: number, y: number, direction: number) {
  const id = -a.index - 1
  const { wristX: x, wristY: h } = a
  if (id === -37 && a.gesture === 'watch') {
    g.fillStyle(outline).fillCircle(x, h, 3.8)
    g.fillStyle(gold).fillCircle(x, h, 2.9)
    g.fillStyle(cream).fillCircle(x, h, 2)
    g.lineStyle(0.9, outline)
      .lineBetween(x, h, x, h - 1.6)
      .lineBetween(x, h, x + 1.3, h)
  }
  if (a.gesture === 'blind' && a.weight > 0.4) {
    g.lineStyle(3.2, outline).lineBetween(lean - 6, y, lean + 6, y)
  }
  if (id !== -48) {
    return
  }
  if (direction > 0) {
    for (const offset of [2, 6]) {
      g.lineStyle(3, outline).strokeCircle(x + offset, h, 3)
      g.lineStyle(1.7, gold).strokeCircle(x + offset, h, 3)
    }
    return
  }
  for (const offset of [0, 6, 3]) {
    const top = h - (offset === 3 ? 12 : 9)
    g.lineStyle(1.6, 0x1e_76_35).lineBetween(x, h, x + offset, top)
    g.fillStyle(outline).fillCircle(x + offset, top, 3.2)
    g.fillStyle(0xff_34_71).fillCircle(x + offset, top, 2.4)
    g.fillStyle(cream).fillCircle(x + offset, top, 1)
  }
}
