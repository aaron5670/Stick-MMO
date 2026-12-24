import { buildings, wheel } from '../../../core/city/districts.ts'
import type { Point } from '../../../core/city/rift-city.ts'
import { fountain } from '../../../core/city/rift-city.ts'
import type { Pen } from '../../../core/ink.ts'
import { brass, cream, ink } from '../../../core/ink.ts'
import { bulbs, glow, smoke, sparkle } from './details.ts'
import { machinery } from './machinery.ts'
import type { reactions } from './reactions.ts'
import type { Stage } from './stage.ts'

function runner(p: Pen, phase: number) {
  const swing = Math.sin(phase) * 0.82 + Math.sign(Math.sin(phase)) * 0.18
  const hip = -56 - 3 * swing * swing
  const metal = p.gradient(-78, -30, '#ffde5e', '#f49913', '#ffd646')
  function cast(d: string) {
    p.line(d, ink, 10)
    p.line(d, '#a3520b', 7.5)
    p.line(d, metal, 5)
    p.line(d, '#fff2a1', 1)
  }
  for (const side of [-1, 1]) {
    const a = swing * side
    const knee = -4 + 16 * a
    const kick = Math.max(0, -a)
    cast(
      `M-4 ${hip}L${knee} ${hip + 15 - 7 * Math.abs(a)}l${-6 - kick * 12} ${-27 - hip - 15 + 7 * Math.abs(a) - kick * 21}h9`
    )
    cast(`M3 ${hip - 11}l${a * 18} 7l9 ${-a * 14}`)
  }
  cast(`M-4 ${hip}l14 -20`)
  p.metal(14, hip - 32, 13)
}
function station(p: Pen, t: number) {
  p.oval(0, -95, 18, 18, '#fff2cc', '#a45a22', 1.4)
  for (let i = 0; i < 12; i += 1) {
    p.local(0, -95, () => {
      p.c.rotate((i * Math.PI) / 6)
      p.line('M0 -16v2', ink, 1.6)
    })
  }
  for (const [a, r] of [
    [t * 0.14, 14],
    [t * 0.0117 - 1, 10],
  ]) {
    p.local(0, -95, () => {
      p.c.rotate(a)
      p.line(`M0 2V${-r}`, ink, 2.3)
    })
  }
  p.metal(0, -95, 2)
}
function train(p: Pen, t: number) {
  smoke(p, 0, -80, t, 0.7)
  for (let i = 0; i < 4; i += 1) {
    const x = -41 + i * 31
    p.box(x - 10, -57, 20, 16, Math.sin(t * 1.6 + i) > 0 ? '#ffe28377' : '#3e2d5588', '')
    p.oval(x + 3 * Math.sin(t + i), -46, 4, 4, '#35253ec9', '')
  }
  const gap = 8 * Math.max(0, Math.min(1, Math.sin(t * 0.65) * 4))
  if (gap) {
    p.box(-71 - gap, -63, 2 * gap, 36, '#31202a', brass)
  }
}

function forge(p: Pen, t: number) {
  for (const x of [-21, 21]) {
    smoke(p, x, -207, t + 25 + x, 0.95)
  }
  for (let i = 0; i < 18; i += 1) {
    const a = (t * (0.6 + (i % 3) * 0.2) + i * 0.61) % 1
    const x = 73 * Math.sin(i * 12) + 10 * Math.sin(6 * a)
    const y = -111 - 73 * a + 7 * Math.sin(i)
    p.line(`M${x} ${y}l-1 ${5 * (1 - a)}`, a < 0.4 ? '#fff5b4' : '#ff7935', 2.4 * (1 - a))
  }
  for (const x of [-133, 133]) {
    glow(p, x, -184, 18 + 6 * Math.sin(4 * t), '#ffbc31')
  }
  for (const x of [-56, 56]) {
    glow(p, x, -131, 28 + 9 * Math.sin(13 * t + x), '#ff8315')
  }
}

function bar(p: Pen, t: number) {
  for (let i = 0; i < 9; i += 1) {
    const a = (t * 0.64 + i * 0.37) % 1
    p.oval(-20 + ((i * 19) % 37), -134 - 27 * a, 1.8, 1.8, cream, '')
    p.oval(-27 + i * 6, -166 + 3 * Math.cos(t * 2 + i), 7, 6, '#fffbe6', '#edb76e', 0.6)
  }
  const drop = Math.max(0, Math.sin(t * 1.4)) * 22
  p.box(-25, -166, 6, 9 + drop, '#fffae5', '#f3c587', 1, 3)
}

function marquee(p: Pen, t: number) {
  bulbs(p, -91, -71, 16, 12, t)
  for (const x of [-135, 135]) {
    sparkle(p, x, -56, t * 2 + x)
  }
  p.local(0, -192, () => {
    glow(p, 44, 9, 14, '#ffc01b')
    p.oval(6, 0, 10 + Math.sin(t * 3), 8, '#f98e9c', '#842a3e', 1.4)
    for (const x of [-4, 4]) {
      p.oval(x, 0, 1.8, 2 + Math.sin(t * 3), '#711936', '')
    }
    if (t % 5 < 4.7) {
      p.oval(-18, -5, 3.8, 4, '#45152a', '')
    }
    p.oval(-19, -6, 1, 1, cream, '')
  })
}

function club(p: Pen, t: number) {
  bulbs(p, -76, -72, 11, 15, t, '#fb4790')
  for (const x of [-104, 104]) {
    p.local(x, -55, () => {
      p.box(-15, -29, 30, 58, '#520d37', '#ff7dcc', 1.7)
      const dx = 5 * Math.sin(t * 4 + x)
      const d = `M0 -12Q${dx * 2} 0 ${dx} 6L-7 24M${dx} 6L8 24M1 -8L-11 ${-8 + 9 * Math.sin(t * 6)}M1 -8L9 -21`
      p.line(d, '#fe2185', 5)
      p.line(d, '#ffcae8', 1.8)
      p.oval(0, -16, 4, 4, '#ff62ba', cream)
    })
  }
  sparkle(p, 42, -169, t * 2)
}
function trailer(p: Pen, t: number) {
  p.local(0, -111, () => {
    p.line('M0 9V-8', ink, 2)
    p.c.rotate(0.64 * Math.sin(t * 0.75))
    p.path('M-12 -6Q0 14 12 -6Z', '#e7e0d9', ink, 1.5)
    p.line('M0 2V-10', ink, 1.5)
    p.oval(0, -10, 2, 2, brass)
  })
  glow(p, -54, -53, 13 + Math.sin(t * 11) * 4, '#76dcff')
}

type Decor = (p: Pen, t: number) => void
const decor: Partial<Record<(typeof buildings)[number][0], Decor>> = {
  station,
  train,
  arena: forge,
  casino: marquee,
  club,
  bar,
  green: trailer,
  rose: trailer,
  blue: trailer,
  yellow: trailer,
  aqua: trailer,
  awning: trailer,
  bike: (p, t) => smoke(p, -33, -7, t, 0.42),
  chopper: (p, t) => smoke(p, -33, -7, t + 1, 0.45),
  police(p, t) {
    if (t % 7 < 2) {
      glow(p, Math.sin(t * 10) > 0 ? 2 : 17, -62, 15, Math.sin(t * 10) > 0 ? '#ff3030' : '#347aff')
    }
  },
  motel(p, t) {
    for (let i = 0; i < 16; i += 1) {
      const a = (i * Math.PI) / 8
      const x = 34 * Math.sin(a) ** 3
      const y = -135 - 2 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))
      if ((i + Math.floor(t * 10)) % 4 === 0) {
        glow(p, x, y, 9, '#ff286a')
      }
    }
  },
  chapel(p, t) {
    p.local(0, -162, () => {
      p.c.rotate(Math.sin(5 * t) * 0.45)
      p.oval(0, 8, 3, 3, brass)
      p.path('M-10 6Q-6 3 -6 -3A6 6 0 0 1 6 -3Q6 3 10 6Z', brass, ink)
      p.line('M-4 -1v3', cream, 2)
    })
  },
  pawn(p, t) {
    sparkle(p, -38, -30, t * 2)
    sparkle(p, 34, -32, t * 2 + 2)
    sparkle(p, 4, -144, t * 2 + 4)
  },
  diner(p, t) {
    smoke(p, -74, -95, t)
    glow(p, 0, -129, 14 + 4 * Math.sin(7 * t), '#ff320b')
  },
  dive(p, t) {
    for (const x of [-9, 9]) {
      glow(p, x, -147, 6 + 4 * Math.sin(t * 2), '#ff3421')
    }
  },
  fire(p, t) {
    if (t % 11 < 3) {
      for (const x of [-49, 49]) {
        glow(p, x, -48, 13 + 6 * Math.sin(10 * t), '#fd3232')
      }
    }
  },
  yard(p, t) {
    glow(p, 93, -170, 10, '#ffc40a')
    sparkle(p, -63, -84, t * 4)
  },
}
export function landmarks(
  s: Stage,
  t: number,
  focus: Point,
  response: ReturnType<ReturnType<typeof reactions>>
) {
  for (const [key, x, y, w] of buildings) {
    const draw = decor[key]
    if (!draw) {
      continue
    }
    const h = ['arena', 'casino', 'yard'].includes(key) ? 290 : 210
    const u = x + w / 2
    s.stamp(`front-${x}-${y}`, u, y - h / 2, y + 0.1, w + 60, h, (p) =>
      p.local(0, h / 2, () => draw(p, t + (x % 7)))
    )
  }
  for (const [x, y] of [fountain, wheel]) {
    s.stamp(`statue${x}`, x, y - 61, y + 0.2, 116, 112, (p) =>
      p.local(0, 61, () =>
        runner(
          p,
          x === fountain[0] ? t * 2.6 + Math.PI * 6 * Math.min(1, Math.max(0, ((t % 9) - 1.6) / 1.8)) : t * 5
        )
      )
    )
  }
  if (Math.hypot(focus[0] - 2018, focus[1] - 1250) < 105) {
    s.stamp('welcome', 2018, 1194, 1250.3, 210, 28, (p) => bulbs(p, -90, 0, 19, 10, t * 1.6))
  }
  machinery(s, t, response.drift)
  const { angle: a, height, magnet } = response.ball
  s.stamp('ball', wheel[0] + 204 * Math.sin(a), wheel[1] + 102 * Math.cos(a), 0, 48, 52, (p) => {
    if (magnet) {
      p.line('M-6 10v9h12v-9', '#cf253d', 5)
    }
    p.oval(2, 4, 9, 5, '#43123288', '')
    p.c.translate(0, -height)
    p.oval(0, 0, 7, 7, p.gradient(-7, 7, cream, brass, '#ad5910'), ink, 1.6)
    sparkle(p, -2, -3, t * 3)
  })
}
