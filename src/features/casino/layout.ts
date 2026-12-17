import { balconyLift, stairFoot, stairTop, stairX, vipLift } from '../../core/city/casino.ts'
import type { Pen } from '../../core/ink.ts'
import { tools } from '../../core/ink.ts'
import { glow } from './room.ts'

const gold = '#ffc34e'
const trim = '#53230e'

// Trace the foreground once. The new cross aisle runs behind the horns, reception and slot marquees.
export const wheelTop = [
  'M138 589 L170 564 Q189 532 218 526 Q239 516 268 518 L269 508',
  'Q215 473 271 435 Q246 466 286 479 Q310 452 348 475 Q371 461 347 434 Q390 460 366 505 L366 525',
  'Q379 515 391 520 Q402 505 416 514 Q437 533 448 550 L490 550',
].join(' ')
export const deskTop =
  'M674 556 L671 551 Q675 532 696 539 Q680 517 698 523 V462 L750 458 L833 430 L911 460 L960 463 V541 Q988 520 983 558'
export const slotsTop = [
  'M1096 548',
  'L1106 518 L1145 510 L1171 517 V538 L1219 523 L1247 531 V552 L1290 544 L1317 548 V591',
  'L1328 571 L1362 581 L1417 575 L1450 585 Q1447 529 1482 538 L1620 571 Q1648 577 1643 592',
].join(' ')
const foreground = [
  'M12 590',
  ...[wheelTop, deskTop, slotsTop].map((edge) => edge.replace('M', 'L')),
  'L1660 585 V941 H12 Z',
].join(' ')

// Continue the tile pattern past the cut, fading into the original light pools.
// The mask follows the props, keeping the carpet, leaves and brass rims opaque.
function marble(p: Pen, blend = false) {
  const { c, box, line, gradient } = p
  c.save()
  c.beginPath()
  c.rect(12, 302, 1648, 360)
  c.clip()
  if (blend) {
    c.clip(
      new Path2D(
        [
          'M12 560 H161 L144 578 L133 606 L118 671 H12 Z',
          'M450 525 H667 L666 556 Q573 580 548 627 H524 Q524 580 450 551Z',
          'M986 525 H1095 L1090 589 L1073 608 Q1057 581 993 565 L988 550 L986 556 Z',
          'M1645 552 H1660 V672 H1638 L1646 605 Z',
        ].join(' ')
      )
    )
  }
  const fade = c.createLinearGradient(0, 302, 0, 654)
  fade.addColorStop(0, '#944522')
  fade.addColorStop(0.31, '#f2a04b')
  fade.addColorStop(0.57, '#d47b39')
  fade.addColorStop(0.8, '#e68c44')
  fade.addColorStop(0.9, '#e88d4677')
  fade.addColorStop(1, '#ed984500')
  box(12, 302, 1648, 360, fade, '')
  const grout = gradient(430, 617, '#78361533', '#78361526', '#78361500')
  for (let i = -770; i < 1680; i += 65) {
    line(`M${i} 302l780 360M${i + 780} 302l-780 360`, grout, 1)
  }
  c.restore()
}

function runner({ box, gradient, path }: Pen, x: number, y: number, width: number, h: number) {
  box(x, y, width, h, gradient(y, y + h, '#600a21', '#c21031', '#850721'), trim, 3, 8)
  box(x + 5, y + 4, width - 10, h - 8, '', gold, 1.8, 5)
  for (let i = 24; i < width - 18; i += 36) {
    path(`M${x + i} ${y + h / 2 - 5}l9 5-9 5-9-5Z`, '#ffb13a38', '#ffbd5e65', 1)
  }
}

function stairs(p: Pen) {
  const { path, gradient, metal, line } = p
  const surface = gradient(stairTop, stairFoot, '#66051a', '#cb132f', '#7c0315')
  for (let y = stairTop; y < stairFoot; y += 8) {
    const x = stairX(y)
    const next = stairX(y + 8)
    path(`M${x - 70} ${y}h140L${next + 70} ${y + 9}h-140Z`, surface, '#580514', 1)
    line(`M${x - 68} ${y}h136`, '#ff6560', 2)
  }
  for (const side of [-1, 1]) {
    let rail = ''
    for (let y = stairTop; y <= stairFoot; y += 8) {
      const x = stairX(y) + side * 68
      rail += `${rail ? 'L' : 'M'}${x} ${y - 22}`
      if ((y - stairTop) % 32 === 0 || y === stairFoot) {
        line(`M${x} ${y}v-22`, trim, 8)
        line(`M${x} ${y}v-22`, gold, 4)
      }
    }
    line(rail, trim, 10)
    line(rail, gold, 6)
    line(rail, '#fff6af', 2)
    for (const y of [stairFoot, stairTop]) {
      const x = stairX(y) + side * 68
      metal(x, y - 22, 9)
      glow(p, x, y - 22, 27)
    }
  }
}

function gallery(p: Pen, art: HTMLImageElement) {
  const { c, box, gradient, local } = p
  marble(p, true)
  runner(p, 125, 337, 1422, 74)
  // Repeat original curtained wall bays between the two new landings.
  for (let i = 0; i < 8; i += 1) {
    c.drawImage(art, 470, 457, 170, 75, 252 + i * 146, 150, 147, 157)
    glow(p, 302 + i * 146, 248, 77)
  }
  box(256, 302, 1160, 8, '#064033', gold, 1.4)
  for (const x of [454, 836, 1218]) {
    const middle = x === 836
    const arrow = x < 836 ? '◀  HIGH ROLLERS' : 'HIGH ROLLERS  ▶'
    const label = middle ? 'THE HOUSE ALWAYS WINS' : arrow
    const w = middle ? 320 : 240
    box(x - w / 2, 198, w, 76, gradient(198, 274, '#084538', '#031d20'), trim, 5, 14)
    box(x - w / 2 + 5, 203, w - 10, 66, '', gold, 2, 11)
    for (let i = -w / 2 + 16; i <= w / 2 - 16; i += 16) {
      for (const y of [210, 262]) {
        glow(p, x + i, y, 8)
        p.oval(x + i, y, 2, 2, '#fff6bb', '')
      }
    }
    p.text(label, x, 244, 20, '#ffe597', 'Georgia')
  }
  for (const east of [false, true]) {
    local(east ? 1672 : 0, 0, () => {
      if (east) {
        c.scale(-1, 1)
      }
      box(12, 40, 257, 280, gradient(40, 320, '#230f1b', '#8b331a', '#3e0e1b'), '', 0)

      box(61, 62, 193, 258, gradient(62, 320, '#150817', '#69271c', '#270c18'), '', 0)
    })
  }
}

function finishTerrace(p: Pen) {
  const { path, oval, line, box, metal, gradient, local, c } = p
  // Continue the staggered stools past the edge of the source balcony.
  for (const [x, y] of [
    [1057, 26],
    [1083, 39],
    [1126, 41],
    [1171, 26],
    [1220, 23],
    [1309, 28],
    [1347, 22],
  ] as const) {
    oval(x, y + 1, 13, 4, '#60251169', '')
    line(`M${x} ${y}v-16`, trim, 5)
    line(`M${x} ${y}v-16`, gold, 2.4)
    oval(x, y, 10, 3, gold, trim, 1.5)
    oval(x, y - 16, 13, 5, '#be0622', '#410711', 2)
  }
  // Round the cloth hem around the service island.
  path('M347 19 Q411 30 489 20 L488 29 Q414 44 346 25Z', '#730b10', '#730b10', 1)
  line('M347 24 Q411 41 488 28', gold, 1.5)
  for (const east of [false, true]) {
    local(east ? 1672 : 0, 0, () => {
      if (east) {
        c.scale(-1, 1)
      }
      line('M61 -18 L226 -5', '#250e0c', 11)
      line('M61 -18 L226 -5', gold, 4)
      for (let i = 0; i < 6; i += 1) {
        const x = 75 + i * 29
        const y = -16 + i * 2.3
        line(`M${x} ${y}v-17`, trim, 7)
        line(`M${x} ${y}v-17`, gold, 3)
      }
      line('M61 -36 L226 -23', trim, 8)
      line('M61 -36 L226 -23', gold, 4)
      box(217, -28, 13, 26, gradient(-28, -2, '#8e3e12', '#ffd157', '#80310c'), trim, 1.4, 2)
      metal(223, -28, 7)
    })
  }
}

export function buildFloor(art: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  canvas.width = art.naturalWidth
  canvas.height = art.naturalHeight + vipLift
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Casino floor unavailable')
  }
  const p = tools(context)
  const { c, box, gradient, local } = p
  c.translate(0, vipLift)
  function layer(lift: number, outline: string) {
    local(0, -lift, () => {
      c.clip(new Path2D(outline))
      c.drawImage(art, 0, 0)
    })
  }
  marble(p)
  layer(0, foreground)
  gallery(p, art)
  // Leave the rail in front and move the furniture back by one carpet width.
  const terrace = gradient(-15, 142, '#aa582c', '#fca54c', '#e68936', '#a85120')
  box(61, -46, 1550, 146, terrace, '')
  box(248, 98, 1176, 43, terrace, '')
  for (const [x, y, w] of [
    [430, 28, 102],
    [1116, 31, 96],
    [1284, 24, 92],
  ] as const) {
    p.oval(x, y, w, 14, '#862121', trim, 2)
    p.oval(x, y, w - 4, 12, '', gold, 1.5)
  }
  layer(
    balconyLift,
    [
      'M0 0 H1672 V375 H1611 V343 L1540 350 L1429 354 L1425 359 L1405 359 L1355 366',
      'L1357 377 H1211 V365 H1185 V383 H1159 L1143 391 H1100 L1070 385 H1044 V365',
      'L1032 362 V380 H973 V355 L701 356 L693 380 H634 V356 L519 351 V377 L521 400 H490 V390',
      'Q425 397 344 383 L340 361 L266 359 L244 359 L140 350 L61 343 V375 H0 Z',
    ].join(' ')
  )
  // Blend the original parquet into the extension between the furniture.
  local(0, 0, () => {
    c.clip(
      new Path2D(
        [
          'M265 -26 V16 H345 L350 -24Z',
          'M519 -16 V20 H634 V-18Z',
          'M696 -21 V16 H972 V-21Z',
          'M1032 -16 V12 H1043 V-16Z',
          'M1359 -20 V16 H1406 V-20Z',
        ].join(' ')
      )
    )
    c.fillStyle = terrace
    for (let y = -26; y < 20; y += 1) {
      c.globalAlpha = Math.min(1, (y + 26) / 20)
      c.fillRect(265, y, 1142, 1)
    }
  })
  for (const [x, y, w] of [
    [255, 0, 20],
    [1416, 0, 20],
    [663, 20, 37],
    [1002, 20, 37],
  ] as const) {
    p.oval(x, y, w, 4, '#69250d47', '')
  }
  finishTerrace(p)

  runner(p, 133, 47, 1406, 58)
  for (const east of [false, true]) {
    local(east ? 1672 : 0, 0, () => {
      if (east) {
        c.scale(-1, 1)
      }
      c.drawImage(art, 12, 385, 49, 203, 12, 4, 50, 315)
      box(61, 99, 195, 14, '#06382b', gold, 2)
      stairs(p)
    })
  }
  layer(
    274,
    'M250 378 Q 465 425 760 402 H 926 Q 1190 423 1418 378 V 418 Q 1180 470 835 428 Q 480 470 250 418 Z '
  )
  // The bulbs travel with the rail, never with the furniture behind it.
  for (const [x, y] of [
    [292, 111],
    [396, 121],
    [535, 126],
    [665, 124],
    [766, 119],
    [905, 119],
    [1005, 124],
    [1135, 126],
    [1275, 121],
    [1380, 111],
  ] as const) {
    p.box(x - 5, y - 7, 10, 22, '#07503d', gold, 1.5, 2)
    glow(p, x, y - 7, 17)
    p.oval(x, y - 7, 5, 5, '#fffac9', '#f6a635', 1.6)
  }
  box(284, -198, 1104, 89, gradient(-198, -124, '#cd782b', '#ffca68', '#8b411d'), trim, 2)
  runner(p, 291, -167, 1090, 44)
  layer(vipLift, 'M247 0 H 1422 V 250 L 1380 249 L 1070 233 L 835 232 L 620 237 L 290 250 H 242 Z ')
  p.line('M284 -112 H1388', '#07362d', 9)
  p.line('M284 -116 H1388', gold, 2)
  p.path('M795 -111 H875 L872 -130 H798Z', '#a9041c', '', 0)
  p.line('M796 -111 L798 -130 M874 -111 L872 -130', gold, 2)
  p.line('M797 -119 H873', '#ff6060', 2)
  for (const x of [271, 1400]) {
    box(x - 20, -188, 40, 44, '#073e32', '#281518', 2, 3)
    box(x - 18, -184, 36, 36, '', gold, 2, 2)
    p.metal(x, -166, 10)
  }
  // Mirror the unobstructed lounge bay behind the champagne service.
  local(1672, -vipLift, () => {
    c.scale(-1, 1)
    c.drawImage(art, 1172, 211, 205, 32, 1172, 211, 205, 32)
  })
  p.line('M291 -173 H1380', '#9b4a1f', 5)
  p.line('M291 -171 H1380', '#ffc85d', 2)
  // Preserve the bottle lip at the head of the PixelFX cascade.
  layer(balconyLift - 16, 'M415 247 L 420 230 L 485 213 L 495 215 L 495 236 L 416 249 Z ')
  return canvas
}
