import type { Point } from '../../../core/city/rift-city.ts'
import { cable } from '../../../core/city/rift-city.ts'
import type { Pen } from '../../../core/ink.ts'
import { brass, cream, ink, shadow } from '../../../core/ink.ts'
import { sign } from './details.ts'
import { arm, ease } from './props.ts'
import type { Stage } from './stage.ts'

function luggage(p: Pen, x: number, y: number) {
  p.box(x - 5, y - 12, 10, 7, brass, ink, 2, 2)
  p.box(x - 14, y - 8, 28, 17, '#905332', ink, 2, 3)
  p.line(`M${x - 8} ${y - 7}v15m16 0v-15`, brass, 2)
  p.text('$', x, y + 4, 10, cream)
}

function terminals(s: Stage, t: number, [x, y]: Point) {
  // The bird dives under the deck well before its trailing banner can cross the boarding zone.
  const clearance = Math.min(x - cable.from[0], cable.to[0] - x)
  const flight = ease((clearance - 190) / 360)
  if (flight > 0) {
    const bird = x + 85 * Math.sin(t * 0.79)
    const h = y + 87 + Math.sin(4 * t) * 10 + (1 - flight) * 86
    s.stamp('draft', bird, h, 990, 174, 76, (p) => {
      p.c.globalAlpha = flight
      p.line('M-7 0l-28 9', ink, 1.3)
      p.local(-57, 10, () => {
        p.c.rotate(Math.sin(8 * t) * 0.11)
        sign(p, 0, 0, 'BET BIG', '#a91834')
      })
      s.effect(p, 'bird', t * 1.6, 0, 0, 0.81)
    })
  }
  const porter = s.performer(-15, ...cable.west, 70)
  if (porter) {
    s.stamp('porter', porter[0] + 14, porter[1] - 10, porter[1] + 1, 48, 42, (p) => luggage(p, 0, 0))
  }
  for (const [u, v] of [cable.west, cable.east]) {
    const dock = ease(1 - Math.abs(x - u) / 210)
    const west = u === cable.west[0]
    s.stamp(`bag${u}`, u + (west ? -65 : 65), v - 10, v + 0.1, 140, 110, (p) => {
      p.c.scale(west ? 1 : -1, 1)
      const dx = 23 * dock
      luggage(p, dx, 0)
      if (west) {
        p.line(`M-12 -4q24 ${-dock * 69 + 15} 55 -2`, '#ba1731', 4)
        p.metal(43, -2, 4)
        for (let i = 0; i < 4; i += 1) {
          p.local(dx + i * 6, -dock * (i * 7 + 6), () => {
            p.c.rotate(t + i * 4)
            p.box(-5, -3, 10, 6, '#76d987')
          })
        }
      } else {
        arm(p, -32, -36, dx, -36 + 24 * dock, '#2b65a8')
        p.box(dx - 10, -33 + 24 * dock, 20, 6, '#b21d29')
        p.oval(dx, -35 + 24 * dock, 4, 5, brass)
      }
    })
  }
}
function arches(s: Stage, t: number, [x, y]: Point) {
  for (const [i, left] of [960, 2726].entries()) {
    for (let j = 0; j < 4; j += 1) {
      const phase = (t * 0.16 + j * 0.25 + i * 0.12) % 1
      const a = phase < 0.4 ? phase : Math.max(0.4, phase - 0.1)
      s.stamp(`slip${i}-${j}`, left + 455 * a, 1334 + 12 * Math.sin(16 * a + j), 1343, 26, 34, (p) => {
        p.c.rotate(a * 15)
        p.box(-5, -8, 10, 16, cream)
        p.line('M-3 -5h6M-3 -2h4M-3 1h6', '#cd3035', 1.3)
      })
    }
    if (x > left && x < left + 410 && Math.abs(y - 1300) < 62) {
      const offset = (x - left) % 54
      s.stamp('toll', x - offset + 27, 1337, 1343, 110, 72, (p) => {
        const follow = offset - 27
        arm(p, 0, 22, follow, -3)
        p.path(`M${follow - 9} -17h18l-3 16h-12Z`, brass, ink, 1.7)
        p.text('$', follow, -5, 11, ink)
      })
    }
  }
}
function walks(s: Stage, t: number, [x, y]: Point) {
  if (x > 1494 && x < 2602 && Math.abs(y - 2140) < 44) {
    s.stamp('hammer', x - 24, 2175, 2178, 84, 86, (p) => {
      const a = Math.sin(t * 11)
      arm(p, -9, 24, 0, 2)
      p.c.rotate(a * 0.8)
      p.box(-2, -24, 5, 30, '#a45227')
      p.box(-11, -27, 20, 8, '#bfbfc8', ink, 2, 2)
    })
  }
  const a = t % 10
  const angler = s.performer(-47, 1880, 645, 130)
  if (angler) {
    s.stamp('fishing', angler[0] + 75, angler[1] + 24, angler[1] + 1, 212, 190, (p) => {
      const lift = ease(a - 2)
      const theft = ease(a - 5)
      const dx = 83 * theft
      const dy = 66 - 77 * lift - 39 * theft
      p.line('M-66 -38l28 -28', ink, 3)
      arm(p, 90, -19, 84, -34)

      p.line(
        `M-38 -66L0 ${66 - 77 * lift}M85 -33L${dx + (85 - dx) * (1 - ease(a - 3))} ${dy * ease(a - 3)}q6 7 9 0`,
        ink,
        1.4
      )
      p.c.globalAlpha = 1 - ease(a - 7) + ease(a - 9)
      luggage(p, dx, dy)
      if (lift > 0.2 && lift < 1) {
        s.effect(p, 'splash', lift, 0, 56, 0.5)
      }
    })
  }
  const slip = t % 8
  s.stamp('badge', 962, 1052, 1053, 94, 100, (p) => {
    const drop = ease(slip - 3)
    if (slip < 4) {
      p.metal(0, -9 + 40 * drop, 8)
      p.text('OK', 0, -6 + 40 * drop, 8, ink)
    } else if (slip < 5) {
      s.effect(p, 'ring', slip - 4, 0, 23, 0.68)
    }
  })
}

function biker(s: Stage, t: number) {
  const a = t % 14
  if (a > 8) {
    return
  }
  const rider = s.performer(-18, 2850, 955, 118)
  if (!rider) {
    return
  }
  const [x, y] = rider
  s.stamp('keys', x + 14, y - 18, y + 1, 84, 48, (p) => {
    if (a < 3) {
      const u = 25 * (1 - ease(a - 1))
      arm(p, 39, -7, u, -4)
      p.oval(u, 0, 4, 4, '', brass, 2)
      p.line(`M${u} 0v9h4`, brass, 3)
    }
  })
  s.stamp('trike', x, y - 6, y + 1, 92, 86, (p) => {
    p.c.globalAlpha = ease(a - 1) - ease(a - 7)
    p.oval(0, 14, 24, 5, shadow, '')
    p.line('M-13 -14l-5 25 19 -8 12 9M-6 2h10', '#df2534', 4)
    for (const i of [-17, 13]) {
      p.oval(i, 11, i < 0 ? 8 : 5, i < 0 ? 8 : 5, '#ffb8dd', ink, 2)
      p.metal(i, 11, 2)
    }
  })
}
export function crossings(s: Stage, t: number, focus: Point, cabin: Point) {
  terminals(s, t, cabin)
  arches(s, t, focus)
  walks(s, t, focus)
  biker(s, t)
}
