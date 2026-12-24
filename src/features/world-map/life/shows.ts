import { props } from '../../../core/city/rift-city.ts'
import { brass, cream, ink, shadow } from '../../../core/ink.ts'
import type { StreetFrame } from '../../../core/protocol.ts'
import { tickMs } from '../../../core/protocol.ts'
import { sign, smoke, sparkle } from './details.ts'
import { arm, cart, ease, receipt } from './props.ts'
import type { Stage } from './stage.ts'

function wish(s: Stage, t: number) {
  const a = t % 9
  if (a > 5.1) {
    return
  }
  const guest = s.performer(-2, 612, 527, 60)
  if (!guest) {
    return
  }
  s.stamp('wish', 574, 480, 517.4, 158, 150, (p) => {
    const cast = ease(a - 0.4)
    const up = ease((a - 1) * 4) - ease((a - 2) * 4)
    if (up > 0) {
      arm(p, -20, 37, -20, 37 - 27 * up, brass)
    }
    if (a > 0.4 && a < 1.6) {
      s.effect(
        p,
        'coin',
        a * 2,
        (guest[0] - 585) * (1 - cast) - 20 * cast,
        (guest[1] - 499) * (1 - cast) + 5 * cast - 43 * Math.sin(Math.PI * cast),
        0.46
      )
    }
    if (a > 1.55 && a < 2.5) {
      s.effect(p, 'splash', a - 1.55, -20, 36, 0.48)
    }
    receipt(p, -41, 5, 52 * (ease(a - 1.8) - ease(a - 4.1)))
    if (a > 2.8 && a < 4.2) {
      sign(p, -40, 42, 'TAX')
    }
  })
}
function market(s: Stage, t: number) {
  for (const [x, y] of props.stall) {
    const a = (t + x) % 12
    const shopper = s.performer(-2, x + 34, y + 28, 48)
    if (a > 9 && x === 678 && shopper) {
      s.stamp('apple', shopper[0] - 8, shopper[1] - 18, shopper[1] + 1, 54, 94, (p) => {
        p.c.globalAlpha = ease(a - 9) - ease(a - 11)
        p.oval(-6, -5 + Math.sin(t * 16) * 3, 6, 6, '#eb2824')
        p.line('M-6 -10l4 -4', '#409235', 2.4)
      })
    }
    if (a < 5) {
      s.stamp(`shots${x}`, x, y - 24, y + 0.1, 78, 50, (p) => {
        const up = ease(a * 4) - ease((a - 4.55) * 3)
        p.c.scale(1, up)
        p.box(-28, -7, 56, 15, '#62313c', brass, 1.2)
        for (let i = -2; i <= 2; i += 1) {
          p.local(i * 10, 0, () => {
            p.path('M-4 -5H4L3 5H-3Z', '#f98818', cream, 1.5)
            p.line('M-2 -3h4', '#fff', 1.5)
          })
        }
        sparkle(p, 18 * Math.sin(t), -4, t * 3)
      })
    }
  }
  s.stamp('departures', 601, 381, 414.3, 90, 42, (p) => {
    const a = t % 12
    p.c.scale(1, Math.min(1, Math.abs(a - 4) * 6, Math.abs(a - 11.8) * 6))
    sign(p, 0, 0, a < 4 ? 'ON TIME' : 'AT THE BAR')
  })
  const a = t % 12
  if (a > 4 && a < 10) {
    s.stamp('keg', 685 + 56 * (a - 4), 272, 272, 60, 54, (p) => {
      p.c.globalAlpha = ease(a - 4) - ease(a - 9)
      cart(p, 0, 16)
      p.box(-13, -17, 26, 25, '#b55b23', ink, 1.7, 7)
      for (const y of [-12, 2]) {
        p.box(-14, y, 28, 4, '#c7c7cf')
      }
      p.text('XXX', 0, 0, 8, cream)
    })
  }
  s.stamp('last-call', 1162, 871, 932.4, 74, 70, (p) => {
    const spin = ease((t % 8) - 4)
    p.oval(0, 0, 16, 16, cream, ink, 2)
    p.line('M0 0v-12', ink, 2)
    p.local(0, 0, () => {
      p.c.rotate(1.05 - (spin * Math.PI) / 6)
      p.line('M0 0V-10', '#d32a31', 3)
    })
    if (spin > 0 && spin < 1) {
      arm(p, 32, 14, 10 - spin * 5, -6 - spin * 5)
    }
  })
}
function nightlife(s: Stage, t: number) {
  s.stamp('vows', 1215, 1940, 1965.4, 170, 170, (p) => {
    const a = t % 10
    const toss = ease(a * 1.1) - ease(a - 3)
    if (toss > 0) {
      const x = toss * 51,
        y = 6 - 30 * toss - 38 * Math.sin(toss * Math.PI)
      if (a > 2.7) {
        arm(p, 2, 10, x, y + 8)
      }
      p.line(`M${x} ${y}v14`, '#2c802e', 5)
      for (const i of [-1, 0, 1]) {
        p.oval(x + i * 6, y + 4 * Math.abs(i), 5, 5, i ? '#fc4374' : cream, ink, 1.2)
      }
      if (a < 1.7) {
        s.effect(p, 'confetti', a / 1.7, 0, -13, 0.88)
      }
    }
    receipt(p, -26, -12, 78 * (ease(a - 1.2) - ease(a - 5)))
    if (a > 2.3 && a < 5) {
      sign(p, -26, 32, 'DUE')
    }
  })
  s.stamp('private', 463, 1935, 1965.3, 84, 108, (p) => {
    const dance = Math.sin(6 * t)
    p.box(-24, -27, 48, 55, '#8e1849', brass, 2, 3)
    sign(p, 0, -29, 'PRIVATE')
    p.oval(-5 + dance * 7, -12, 7, 7, ink)
    p.line(`M${-5 + dance * 7} -9L-4 9L-14 23M-4 9L1 23M-4 -3L12 3`, ink, 4)
    p.line(`M${11 + 9 * dance} -18L12 20`, cream, 2)
    p.path('M8 14h8l6 10H2Z', '#ecad65')
    p.line(`M-29 34q29 ${10 + dance * 6} 58 0`, '#ba103c', 4)
    for (const x of [-29, 29]) {
      p.metal(x, 34, 4)
    }
  })
  const customer = s.performer(-11, 700, 2270, 100)
  if (!customer) {
    return
  }
  s.stamp('coffee', customer[0] + 24, customer[1] - 14, customer[1] + 1, 123, 98, (p) => {
    const a = t % 8
    const turn = ease(a - 3.5) - ease(a - 6)
    p.local(-9, -12, () => {
      p.c.rotate(ease(a - 1) - ease(a - 3))
      p.oval(0, 0, 9, 7, '#563222', cream, 1.7)
      p.line('M-8 -6h19', ink, 3)
    })
    if (a > 2 && a < 2.6) {
      p.oval(3, -9 + ease((a - 2) * 1.7) * 36, 2, 3, '#562623')
    }
    p.local(4, 4, () => {
      p.c.rotate(turn * Math.PI)
      p.line('M7 -4q10 5 0 7', ink, 2)
      p.box(-6, -6, 13, 12, cream)
      p.oval(0, -5, 6, 2, ink)
      p.oval(0, 6, 6, 2, ink)
    })
    if (turn > 0.8) {
      sign(p, 4, 24, 'BOTTOMLESS')
    }
    smoke(p, -10, -15, t, 0.45)
  })
}
function court(s: Stage, t: number) {
  const a = t % 7
  const shot = ease(a - 2)
  const fall = ease((a - 3) * 2)
  const slip = ease((a - 2.65) * 4) - ease(a - 4)
  s.stamp('rim', 525, 2354, 2383, 122, 68, (p) => {
    p.box(-20, -24, 40, 26, '#fff5ed', '')
    p.box(-10, -17, 20, 13, '', '#c53d2b', 2)
    p.box(-12, -3, 24, 7, '#fff5ed', '')
    if (slip) {
      arm(p, 46, 2, 10 + slip * 22, 0)
    }
    p.oval(slip * 22, 0, 10, 3, '', '#d92b23', 2.4)
  })
  const x = 463 + 62 * shot + 57 * fall - 119 * ease((a - 4) / 3)
  const bounce = Math.abs(Math.sin(a * Math.PI * 2))
  const h =
    7 + (1 - shot) * bounce * 27 + 58 * (shot - fall) + Math.sin(shot * Math.PI) * 51 + fall * bounce * 22
  s.stamp('basketball', x, 2351, 2420, 48, 164, (p) => {
    p.oval(0, 68, 9, 3, shadow, '')
    p.c.translate(0, 68 - h)
    p.c.rotate(a * 6)
    p.oval(0, 0, 8, 8, '#ff912a', ink, 1.6)
    p.line('M-8 0h16M0 -8v16M-6 -5q5 5 0 10M6 -5q-5 5 0 10', ink, 1.2)
  })
  const fan = s.performer(-12, 613, 2421, 84)
  if (fan && shot > fall) {
    s.stamp('fan', fan[0], fan[1] - 51, fan[1] + 1, 56, 28, (p) => sign(p, 0, 0, 'GO!', '#bc3020'))
  }
}

// Attach props to the shared Director's actual beats, including mid-event joins and interruptions.
function business(s: Stage, frame: StreetFrame) {
  for (const { id, line, feet, at, ambientUntil } of frame.reactions ?? []) {
    const ms = frame.tick * tickMs
    if (!(line && feet && ambientUntil && ms >= at && ms < ambientUntil)) {
      continue
    }
    const u = (ms - at) / (ambientUntil - at)
    s.stamp(`business${id}`, feet[0] + 15, feet[1] - 22, feet[1] + 1, 56, 58, (p) => {
      const y = -15 * Math.sin(Math.PI * u)
      if (line === 'wallet' || line === 'tip' || line === 'bribe') {
        p.box(-7, y, 14, 9, '#984729', ink, 1.6, 2)
        p.box(-5, y - 3, 10, 5, '#76da72')
        p.metal(4, y + 4, 2)
      } else if (line === 'watch' || line === 'pawn') {
        p.oval(0, y, 7, 7, cream, brass, 3)
        p.line(`M0 ${y - 4}v4h4`, ink, 1.5)
        sparkle(p, 4, y - 4, u * 10)
      } else if (line === 'drinks' || line === 'flamingo') {
        s.effect(p, 'confetti', u, 0, 0, 0.32)
      }
    })
  }
}
export function shows(s: Stage, t: number, frame: StreetFrame) {
  wish(s, t)
  market(s, t)
  nightlife(s, t)
  court(s, t)
  business(s, frame)
}
