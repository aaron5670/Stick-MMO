import type Phaser from 'phaser'
import { headHeight } from '../../../core/city/hitboxes.ts'
import type { Pose } from '../../../core/city/pistol.ts'
import { handHeight, reach } from '../../../core/city/pistol.ts'
import type { Actor } from './acting.ts'
import { limbs } from './gait.ts'

type Ink = Phaser.GameObjects.Graphics
const charcoal = 0x10_0f_14
const ivory = 0xff_f8_d3
const cyan = 0x42_eb_ff
export function disc(g: Ink, x: number, y: number, r: number, colour: number) {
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
  if (pose.shotgun) {
    g.fillStyle(charcoal).fillRect(-9, -4, 22, 7).fillRect(-15, 1, 7, 6).fillTriangle(-14, 1, -6, -4, -6, 4)
    g.fillStyle(0xd8_e2_f6).fillRect(-7, -3, 19, 1)
    g.fillStyle(0x62_64_7a).fillRect(-6, -1, 18, 2)
    g.fillStyle(charcoal).fillRect(-1, 0, 10, 5)
    g.fillStyle(0xe6_1c_40).fillRect(0, 1, 8, 3).fillRect(-14, 2, 5, 4)
    g.fillStyle(0xff_ae_77).fillRect(1, 1, 6, 1).fillRect(-13, 2, 4, 1)
    g.restore()
    return
  }
  if (pose.ak) {
    g.fillStyle(charcoal)
      .fillRect(-16, -3, 21, 6)
      .fillRect(-16, 1, 6, 4)
      .fillRect(5, -2, 8, 3)
      .fillRect(9, -4, 2, 3)
      .fillRect(-7, 1, 3, 6)
    g.lineStyle(4, charcoal).beginPath().moveTo(-1, 2).lineTo(0, 6).lineTo(3, 9).strokePath()
    g.fillStyle(0xd8_61_20).fillRect(-15, -2, 6, 5).fillRect(0, -2, 5, 4)
    g.fillStyle(0xff_b4_55).fillRect(-15, -2, 6, 1).fillRect(0, -2, 5, 1)
    g.fillStyle(0x63_ff_da).fillRect(-8, -2, 7, 1)
    g.restore()
    return
  }
  if (pose.rpg) {
    launcher(g)
    g.restore()
    return
  }
  if (pose.orb) {
    // The two arcs cradle a floating core that contracts on release.
    g.translateCanvas(6, 0).scaleCanvas(1 - kick * 0.25, 1 - kick * 0.25)
    disc(g, 0, 0, 5.5, 0x6b_2c_c0)
    g.fillStyle(0xc6_84_ff).fillCircle(-0.5, -0.5, 3.8)
    g.fillStyle(0xff_ff_ff).fillCircle(-1, -1, 2)
    g.rotateCanvas(-0.55).lineStyle(2.4, charcoal).strokeEllipse(0, 0, 17, 5)
    g.lineStyle(1.2, 0xec_c8_ff).strokeEllipse(0, 0, 17, 5)
    g.restore()
    return
  }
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

function launcher(g: Ink) {
  g.fillStyle(charcoal)
    .fillRect(-18, -4, 27, 8)
    .fillRect(-21, -6, 5, 12)
    .fillRect(5, -6, 4, 12)
    .fillTriangle(8, -5, 8, 5, 16, 0)
    .fillRect(-4, 3, 4, 5)
  g.fillStyle(0x40_4d_24)
    .fillRect(-17, -3, 22, 6)
    .fillStyle(0x79_8c_38)
    .fillRect(-17, -3, 22, 4)
    .fillStyle(0xd5_e5_75)
    .fillRect(-16, -3, 20, 1)
  for (const x of [-20, 6]) {
    g.fillStyle(0x6a_6e_85).fillRect(x, -5, 2, 10).fillStyle(ivory).fillRect(x, -5, 2, 2)
  }
  g.fillStyle(0xfc_6d_20)
    .fillRect(-13, -3, 2, 6)
    .fillRect(1, -3, 2, 6)
    .fillTriangle(9, -3, 9, 3, 14, 0)
    .fillStyle(0xff_de_56)
    .fillTriangle(9, -3, 9, 0, 14, 0)
}

function playerMarker(g: Ink, y: number, angle = 0) {
  g.lineStyle(4, charcoal, 0.42).strokeEllipse(0, 0, 35, 13)
  g.lineStyle(2.4, ivory).strokeEllipse(0, 0, 35, 13)
  // Keep the marker clear as the pistol passes above the head.
  const tip = y - 13 - Math.max(0, -Math.sin(angle) - 0.8) * 40
  g.fillStyle(cyan).fillTriangle(-6, tip - 6, 6, tip - 6, 0, tip)
  g.lineStyle(1.4, charcoal).strokeTriangle(-6, tip - 6, 6, tip - 6, 0, tip)
}

function playerLegs(g: Ink, swing: number, brace: number) {
  for (const side of [-1, 1]) {
    const stride = side * swing
    g.moveTo(0, -14)
      .lineTo(side * 2 + stride * 3 + brace * 2, -7)
      .lineTo(side * (5 + brace * 4) + stride * 4, -Math.max(0, stride) * 3)
  }
}
function facing(g: Ink, walking: boolean, angle?: number) {
  const sign = angle === undefined ? g.scaleX : Math.sign(Math.cos(angle))
  if (!walking && angle !== undefined) {
    g.scaleX = sign
  }
  return sign * g.scaleX
}
// Keep the feet on the pavement. Swing opposite arms and legs, with a small
// vertical rebound at each passing pose. The gait is driven by distance travelled.
export function figure(
  g: Ink,
  colour: number,
  phase: number,
  walking: boolean,
  pose: Pose = {},
  role: 'hero' | 'player' | Actor = 'player'
) {
  const hero = role === 'hero'
  const ink = pose.flash ? 0xff_ff_ff : charcoal
  const npc = typeof role === 'object' ? role : undefined
  const armed = !npc || pose.aim !== undefined
  const angle = pose.aim ?? pose.angle
  const flip = facing(g, walking, angle)
  const kick = pose.kick ?? 0
  const brace = walking ? 0 : (pose.lift ?? 0)
  const swing = walking ? Math.sin(phase) : 0
  const bob = walking ? Math.abs(swing) * 2 : Math.sin(phase) * 0.65
  const y = -headHeight + brace + (npc?.dip ?? bob)

  const lean = (npc?.lean ?? (walking ? 2 : brace)) - kick * 3 * flip + (pose.stagger ?? 0) * g.scaleX
  g.clear().fillStyle(0x26_14_24, 0.26).fillEllipse(3, 0, 23, 6)
  if (hero) {
    playerMarker(g, y, angle)
  }
  g.lineStyle(hero ? 2.8 : 2.1, ink)
    .beginPath()
    .moveTo(lean, y)
    .lineTo(0, -14)
  if (npc) {
    limbs(g, npc, lean, y, armed)
  } else {
    playerLegs(g, swing, brace)
  }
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
