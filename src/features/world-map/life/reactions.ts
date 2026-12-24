import { bridges, buildings } from '../../../core/city/districts.ts'
import type { Point } from '../../../core/city/rift-city.ts'
import { props } from '../../../core/city/rift-city.ts'
import type { Pen } from '../../../core/ink.ts'
import { brass, cream, ink } from '../../../core/ink.ts'
import type { StreetFrame } from '../../../core/protocol.ts'
import { tickMs } from '../../../core/protocol.ts'
import { ballMotion, proximity } from './contact.ts'
import { glow, sign } from './details.ts'
import { attendant, ease } from './props.ts'
import type { Stage } from './stage.ts'

function flock(s: Stage, t: number, x: number, y: number, age: number) {
  const rise = age < 0 ? 0 : Math.min(1, age / 1.1)
  if (rise === 1) {
    return
  }
  for (let i = 0; i < 1 + (x % 3); i += 1) {
    const side = i === 1 ? -1 : 1
    const a = t * 3 + i * 8
    const u = x + (i - 1) * 21 + rise * side * (56 + 20 * i)
    const v = y + 4 * Math.sin(i * 4) - rise * rise * 118
    s.stamp(`bird-${x}-${y}-${i}`, u, v, y + 2, 58, 50, (p) => {
      const { c, oval, line } = p
      c.scale(side, 1)
      if (rise) {
        c.globalAlpha = 1 - rise ** 3
        s.effect(p, 'bird', a / 3, 0, 0, 0.68)
        return
      }
      const hop = Math.max(0, Math.sin(a)) ** 6
      oval(0, 1, 7, 2, '#43223655', '')
      c.translate(0, -4 * hop)
      line('M-3 0v-4M2 0v-4', '#b6612a', 1.5)
      oval(0, -6, 7, 4.7, '#8399c6')
      oval(-2, -6, 5, 3, '#596898')
      const h = -10 + 5 * Math.max(0, Math.cos(a * 1.6))
      oval(5, h, 4, 4, '#82c4d2')
      oval(6, h - 1, 1, 1, ink)
      p.path(`M9 ${h - 1}l4 2h-4Z`, brass, ink, 0.6)
    })
  }
  if (rise > 0) {
    s.stamp(`feather-${x}-${y}`, x + 20 * rise, y - 40 * Math.sin(rise * Math.PI), y + 1, 20, 20, (p) => {
      p.c.rotate(rise * 8)
      p.oval(0, 0, 6, 2, cream, ink, 0.7)
      p.line('M-7 0H2', '#64779b')
    })
  }
}
function blinds(p: Pen, age: number) {
  const shut = age < 0 ? 0 : Math.min(1, age * 5)
  p.box(-17, -13, 34, 26, '#ffb441', ink, 1.3, 1)
  for (const i of [-1, 1]) {
    const x = i * (6 + shut * 5)
    p.oval(x, -4 + shut * 15, 4, 4, ink)
    p.line(`M${x} ${shut * 15}v10`, ink, 3)
    p.box(i < 0 ? -17 : 13 - 13 * shut, -13, 4 + 13 * shut, 26, '#c32858', ink, 0.7)
  }
  if (age > 0.3 && age < 5) {
    const v = -19 + 2 * Math.sin(age * 12)
    p.path(`M-4 ${v - 17}h8v8h6l-10 10 -10 -10h6Z`, '#ff1950', cream, 1.6)
  }
}
function bridge(s: Stage, [x, y]: Point, stride: number, impact: number) {
  for (const [kind, u, v, a, b, r] of bridges) {
    if (kind !== 'wood') {
      continue
    }
    const vertical = u === a
    const length = a - u + b - v
    const along = vertical ? y - v : x - u
    if (along < 0 || along > length || Math.abs(vertical ? x - u : y - v) > r) {
      continue
    }
    const gap = length / Math.ceil(length / 12)
    const pos = gap * (Math.min(Math.floor(along / gap), Math.ceil(length / gap) - 1) + 0.5)
    s.stamp('footfall', vertical ? u : u + pos, vertical ? v + pos : v, 0, 112, 112, (p) => {
      if (vertical) {
        p.c.rotate(Math.PI / 2)
      }
      const press = impact * (2 + Math.cos(stride / 5))
      p.box(-gap / 2, -r + 2, gap, 2 * r - 4, '#923a1033', ink, 0.6)
      for (const side of [-1, 1]) {
        const h = side * r
        p.line(`M-23 ${h}q23 ${press * 2} 46 0`, '#814622', 2)
        p.oval(0, h - side * 5 - press, 2.1, 2.1, '#c8dcef')
      }
    })
  }
}

export function reactions() {
  const age = proximity()
  const ball = ballMotion()
  let noise = -10
  let last: Point = [0, 0]
  let moved = 0
  let drift = 0
  let previous = 0
  return (s: Stage, view: StreetFrame, feet: Point, stride: number, fired: boolean) => {
    const [x, y] = feet
    const t = (view.tick * tickMs) / 1000
    if (t < noise) {
      noise = -10
    }
    if (
      fired ||
      view.shots?.some(
        ([, shot]) =>
          Math.abs(t * 1000 - shot.at) < 130 && Math.hypot(shot.from[0] - x, shot.from[1] - y) < 156
      )
    ) {
      noise = t
    }
    if (Math.hypot(x - last[0], y - last[1]) > 1 || t < moved) {
      last = feet
      moved = t
    }
    const scared = t - noise < 2.1
    const near = (a: number, b: number, r: number) => Math.hypot(x - a, y - b) < r
    benches(s, t, x, near, age, scared, t - moved)
    streets(s, t, near, age, scared)
    bridge(s, feet, stride, Math.max(0, 1 - (t - moved) * 4))
    const pool = age('pool', near(3320, 2150, 102), t)
    const dt = t - previous
    previous = t
    drift = dt < 0 ? 0 : drift + ((pool < 0 ? 0 : 16) - drift) * (1 - Math.exp(-dt * 5))
    if (pool >= 0) {
      s.stamp('guard', 3428, 2125, 2150.4, 64, 100, (p) => {
        const count = Math.min(2, Math.floor(pool * 2) + 1)
        attendant(p, 0, 23, '#f13630', Math.sin(pool * 9), 8 + Math.sin(pool * 12) * 7, -1)
        if (pool < 1) {
          sign(p, 0, -34, String(count))
        }
      })
    }
    if (pool > 1) {
      s.stamp('full', 3392, 2112, 2150.3, 54, 60, (p) => {
        p.line('M0 24V0', ink, 3)
        sign(p, 0, 0, 'FULL', '#b32230')
      })
    }
    return { drift, ball: ball(t, feet), scared }
  }
}

type Near = (a: number, b: number, r: number) => boolean
type Age = ReturnType<typeof proximity>
function benches(s: Stage, t: number, x: number, near: Near, age: Age, scared: boolean, idle: number) {
  for (const [a, b] of props.bench) {
    const u = a + 41
    const flee = age(`birds${a}:${b}`, near(u, b, scared ? 200 : 58), t)
    if (s.visible(u, b, 240, 290)) {
      flock(s, t, u, b, flee)
    }
    if (idle > 3 && near(a, b, 54)) {
      s.stamp('nosy', a, b - 28, b + 0.1, 58, 60, (p) => {
        p.line('M0 10v10m-9 -4h18', ink, 3)
        p.oval(0, 4, 8, 8, '#a8cd4c', ink, 1.7)
        const direction = Math.sign(x - a)
        p.oval(4 * direction, 3, 2, 2, ink)
        if (idle < 6) {
          sign(p, 0, -13, 'RENT?')
        }
      })
    }
  }
}
function streets(s: Stage, t: number, near: Near, age: Age, scared: boolean) {
  const hide = age('motel', near(842, 1955, scared ? 220 : 95), t)
  s.stamp('blinds', 804, 1901, 1930.2, 45, 90, (p) => {
    p.c.scale(0.78, 0.86)
    blinds(p, hide)
  })
  const watch = age('canal', near(415, 955, scared ? 220 : 116), t)
  for (const [x, delay] of [
    [381, 0],
    [453, 0.55],
  ]) {
    if (watch > delay) {
      s.stamp(`watch${x}`, x, 884, 927.2, 28, 34, (p) => {
        p.box(-6, -14, 12, 28, '#462533', ink)
        const h = 7 - 12 * Math.min(1, (watch - delay) * 5)
        p.oval(0, h, 6, 6, '#ed9251')
        for (const side of [-1, 1]) {
          p.oval(side * 4, h - 1, 4, 4, '#82eaff', ink, 2)
        }
        if (watch > 2.5 - delay) {
          p.box(-7, -14, 14, 28, '#88223e')
        }
      })
    }
  }
  for (const [a, b] of props.stall) {
    const close = age(`stall-${a}`, near(a, b, scared ? 210 : 65), t)
    if (close >= 0) {
      s.stamp(`face-${a}`, a, b - 22, b + 0.2, 80, 20, (p) => {
        p.c.scale(1, ease(close * 6))
        sign(p, 0, 0, 'FRUIT!', '#276034')
      })
    }
  }
  if (scared) {
    for (const [key, a, b, w] of buildings) {
      if (
        (key === 'police' || key === 'car' || key === 'bike' || key === 'chopper') &&
        near(a + w / 2, b, 170)
      ) {
        s.stamp(`alarm${a}`, a + w / 2, b - 14, b + 0.2, w + 40, 48, (p) => {
          for (const side of [-1, 1]) {
            glow(p, side * (w / 2 - 6), 0, 11 + Math.sin(17 * t) * 7, '#ff6327')
          }
        })
      }
    }
  }
}
