import { casinoUnits, stoolBases } from '../../core/city/casino.ts'
import { headHeight } from '../../core/city/hitboxes.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { Pen } from '../../core/ink.ts'
import { tools } from '../../core/ink.ts'
import { deskTop, slotsTop, wheelTop } from './layout.ts'

const ink = '#100f14'

// Use street units for the player, marker and gait, independent of the floor artwork.
function figure({ c, local, oval, path, line }: Pen, [x, y]: Point, hero: boolean, swing: number) {
  local(x, y, () => {
    c.scale(casinoUnits, casinoUnits)
    const head = -headHeight + Math.abs(swing) * 2
    oval(3, 0, 11.5, 3, '#26142442', '')
    if (hero) {
      oval(0, 0, 17.5, 6.5, '', '#100f146b', 4)
      oval(0, 0, 17.5, 6.5, '', '#fff8d3', 2.4)
      path(`M-6 ${head - 19}h12l-6 6Z`, '#42ebff', ink, 1.4)
    }
    const stroke = hero ? 2.8 : 2.1
    line(`M0 ${head}V-14`, ink, stroke)
    for (const side of [-1, 1]) {
      const stride = side * swing
      line(
        `M0 -14L${side * 2 + stride * 3} -7L${side * 5 + stride * 4} ${-Math.max(0, stride) * 3}M0 -21L${side * 7 - stride * 3} ${-12 - Math.abs(stride) * 2}`,
        ink,
        stroke
      )
    }
    const r = hero ? 7.8 : 6.5
    oval(0, head, r, r, hero ? '#068dff' : '#62ebbc', ink, 1.7)
    oval(-2.4, head - 3, 1.5, 0.9, '#ffffff61', '')
  })
}

// The seat cushion sits 15 floor units above its collision centre.
export function sit(p: Pen, feet: Point, seat: Point, progress: number, hero: boolean, reaction = 0) {
  const { local, line, oval, path } = p
  const x = feet[0] + (seat[0] - feet[0]) * progress
  const y = feet[1] + (seat[1] - feet[1]) * progress
  local(x, y, () => {
    const hip = -26 + 11 * progress
    const lean = -4 * progress
    const head = hip - 29 - 4 * reaction
    for (const side of [-1, 1]) {
      const knee = side * (9 + 6 * progress) - 6 * progress
      line(`M0 ${hip}L${knee} ${hip + 13 - 11 * progress}L${knee + side * 2} ${-3 * progress}`, ink, 5)
      line(
        `M${lean} ${hip - 17}L${side * (12 + 6 * reaction)} ${hip - 9 - 18 * reaction}L${side * (14 + 10 * progress) - 5 * progress} ${hip + 3 - 31 * progress - 20 * reaction}`,
        ink,
        5
      )
    }
    line(`M0 ${hip}L${lean} ${head}`, ink, 5)
    oval(lean, head, 14, 14, hero ? '#068dff' : '#62ebbc', ink, 3)
    oval(lean - 5, head - 5, 3, 2, '#ffffff70', '')
    if (hero) {
      path(`M${lean - 9} ${head - 32}h18l-9 10Z`, '#42ebff', ink, 2)
    }
  })
}

// The casino plate is flattened. Cut the walking figure around foreground art
// instead of painting floor pixels over the crowd, effects and other guests.
function cover(
  left: number,
  top: number,
  right: number,
  depth: number | ((x: number) => number),
  shape: Path2D
) {
  const outside = new Path2D()
  outside.rect(0, 0, 1672, 941)
  outside.addPath(shape)
  const behind = (x: number, y: number) => y < (typeof depth === 'number' ? depth : depth(x))
  return { left, top, right, behind, shape, outside }
}
// The bank steps down towards the IOU printer. A single depth would cut
// through guests standing in front of the shallower brass cabinets.
function cabinetDepth(x: number) {
  if (x < 1155) {
    return 660
  }
  if (x < 1217) {
    return 681
  }
  if (x < 1297) {
    return 708
  }
  if (x < 1377) {
    return 745
  }
  return 770
}
function furniture() {
  return [
    cover(120, 430, 530, 670, new Path2D(`${wheelTop} Q543 600 516 680 H130 Q106 630 138 589Z`)),
    cover(670, 430, 986, 590, new Path2D(`${deskTop} L975 605 H683Z`)),
    cover(
      1076,
      510,
      1646,
      cabinetDepth,
      new Path2D(
        `${slotsTop} L1635 652 L1610 750 H1300 L1294 698 L1215 680 L1155 655 H1087 L1076 612 L1093 593Z`
      )
    ),
    cover(268, 701, 588, 810, new Path2D('M268 805L323 744L495 701L563 706L588 732L579 810H268Z')),
    cover(1106, 751, 1156, 817, new Path2D('M1106 815V805L1122 752L1138 754L1156 808L1148 818Z')),
    ...stoolBases.map(([x, y]) => {
      const shape = new Path2D()
      shape.ellipse(x, y - 30, 20, 12, 0, 0, Math.PI * 2)
      shape.rect(x - 4, y - 18, 8, 18)
      return cover(x - 21, y - 43, x + 21, y, shape)
    }),
  ]
}
// Composite the echo once so overlapping limbs never bleed through the head.
function echoPen() {
  const canvas = document.createElement('canvas')
  canvas.width = 240
  canvas.height = 360
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Casino silhouette unavailable')
  }
  context.scale(3, 3)
  return tools(context)
}
let echo: Pen | undefined
let covers: ReturnType<typeof furniture> | undefined
export function guestPlayer(p: Pen, feet: Point, hero: boolean, swing: number) {
  const [x, y] = feet
  const { c } = p
  covers ??= furniture()
  c.save()
  const nearby = covers.filter(
    (item) => item.behind(x, y) && y + 17 >= item.top && x + 37 >= item.left && x - 37 <= item.right
  )
  // Sample the centre line in street units, independent of camera zoom.
  c.save()
  c.resetTransform()
  const hidden =
    hero &&
    nearby.some((item) =>
      [9, 20, 30].some((offset) => c.isPointInPath(item.shape, x, y - offset * casinoUnits))
    )
  c.restore()
  for (const item of nearby) {
    c.clip(item.outside, 'evenodd')
  }
  figure(p, feet, hero, swing)
  c.restore()
  if (hidden) {
    c.save()
    c.globalAlpha = 0.76
    echo ??= echoPen()
    echo.c.clearRect(0, 0, 80, 120)
    figure(echo, [40, 96], true, swing)
    c.drawImage(echo.c.canvas, x - 40, y - 96, 80, 120)
    c.restore()
  }
}
