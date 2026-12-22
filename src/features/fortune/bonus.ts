import type { FortuneView } from '../../core/city/fortune.ts'
import { bonusTime, names, wedges } from '../../core/city/fortune.ts'
import type { Pen } from '../../core/ink.ts'
import { pyro, spark } from './effects.ts'

const gold = '#ffcf45'
const paper = '#fffad5'
const ink = '#170725'
const neon = ['#ff69ca', '#ffe260', '#5bfaff']
type Player = FortuneView['seats'][number]

function marquee(p: Pen, hit: number, t: number) {
  const { path, c, local, box, text, oval, gradient } = p
  const hue = ['#2623aa', '#87125e', '#b10951', '#9f121c'][hit - 4]
  oval(0, 0, 292, 299, gradient(-270, 280, hue, '#30093f', ink), gold, 5)
  local(0, 0, () => {
    c.rotate(t * 0.16)
    for (let i = 0; i < 20; i += 1) {
      path('M0 0L-19 -283H19Z', '#ff99ee1a', '')
      c.rotate(Math.PI / 10)
    }
  })
  box(-225, -294, 450, 86, gradient(-290, -210, gold, paper, '#b8540e', gold), ink, 6, 23)
  box(-213, -282, 426, 62, gradient(-283, -220, hue, ink), ink, 4, 12)
  for (let i = -9; i <= 9; i += 1) {
    const color = (i + Math.floor(t * 8)) % 3 ? paper : '#ff4337'
    for (const y of [-288, -214]) {
      oval(i * 22, y, 4, 4, color, ink, 1)
    }
  }
  text(names[hit].toUpperCase(), 0, -234, 49, paper, 'system-ui')
  for (const x of [-176, 176]) {
    text('★', x, -239, 32, gold)
  }
}
function tag(p: Pen, label: string, y: number, color = gold) {
  p.box(-165, y - 37, 330, 74, ink, color, 5, 24)
  p.text(label, 0, y + 16, label.length > 8 ? 35 : 50, color, 'system-ui')
}

// The cups catch the token when its engraved face settles.
function sling(p: Pen, bounce: number) {
  const { local, c, path, line, text, gradient } = p
  for (const sign of [-1, 1]) {
    local(0, 46 + bounce, () => {
      c.scale(sign, 1)
      line('M156 33L201 -130', ink, 22)
      line('M156 33L201 -130', '#fa3185', 10)
      path(
        'M0 35Q115 28 164 -46Q205 75 94 92Q20 104 0 35Z',
        gradient(-32, 96, '#ffb9c9', '#f91576', '#5a0634'),
        ink,
        7
      )
      line('M10 39Q105 52 166 -34', paper, 4)
      text('★', 100, 67, 44, ink)
    })
  }
  p.text('♥', 0, 107 + bounce, 46, gold)
}
function toss(p: Pen, v: FortuneView, u: number) {
  const [n] = v.path
  const angle = (Math.PI * 10 + n * Math.PI) * (1 - (1 - u) ** 2)
  const face = Math.cos(angle) < 0 ? 1 : 0
  const height = Math.sin(Math.PI * u)
  const bounce = u === 1 ? 0 : Math.cos(u * 24) * 9
  const y = -15 - height * 78 + bounce
  p.local(0, y, () => {
    p.c.rotate(0.24 * Math.sin(2 * Math.PI * u))
    const depth = 10 * Math.abs(Math.sin(angle))
    p.oval(0, 0, Math.abs(Math.cos(angle)) * 103 + depth, 103, '#b95d10', ink, 7)
    p.c.scale(Math.max(0.02, Math.abs(Math.cos(angle))), 1)
    p.oval(0, 0, 103, 103, p.gradient(-103, 103, paper, '#ff9b0a', paper, gold), ink, 4)
    p.oval(0, 0, 88, 88, ink, neon[face], 6)
    p.text(face ? 'TAILS' : 'HEADS', 0, -24, 31, neon[face])
    p.text(`${v.prizes[face]}×`, 0, 30, 54, paper)
    p.text('♥', 0, 66, 33, gold)
  })
  sling(p, bounce)
  for (const [i, price] of v.prizes.entries()) {
    const x = i ? 92 : -92
    const lit = u === 1 && i === face
    p.box(x - 87, 156, 174, 90, lit ? neon[i] : ink, neon[i], 4, 17)
    p.text(i ? 'TAILS' : 'HEADS', x, 190, 24, lit ? ink : neon[i])
    p.text(`${price}×`, x, 233, 40, lit ? ink : paper)
  }
}

function drop(p: Pen, v: FortuneView, u: number, t: number) {
  const x = (row: number) => v.path[row] * 48 - row * 24
  const y = (row: number) => -148 + row * 36
  const step = Math.min(7, Math.floor(u * 8))
  const f = u * 8 - step
  for (let row = 0; row < 8; row += 1) {
    for (let i = 0; i <= row; i += 1) {
      const cx = (i - row / 2) * 48
      const cy = y(row) + 19
      if (row <= step && i === v.path[row]) {
        p.oval(cx, cy, 12, 12, neon[0], paper, 2)
      }
      p.metal(cx, cy, 8)
    }
  }
  for (const [i, n] of v.prizes.entries()) {
    const pos = (i - 4) * 48
    const landed = i === v.path[8] && u >= 1
    p.box(pos - 23, 157, 46, 46, landed ? gold : ink, landed ? paper : gold, 2, 7)
    p.text(String(n), pos, 187, 21, landed ? ink : paper)
  }
  const cx = x(step) + (x(step + 1) - x(step)) * f
  const cy = y(step) + f * 36 - 18 * Math.sin(f * Math.PI)
  if (t && u < 1) {
    spark(p, x(step), y(step) + 18, 0.77, f * 0.43)
  }
  p.oval(cx, cy, 17, 17, p.gradient(cy - 15, cy + 15, paper, '#ff47a7', '#a20932'), ink, 3)
  p.text('♥', cx, cy + 7, 20, paper)
  if (u === 1) {
    tag(p, `${v.prizes[v.path[8]]}×`, 248)
  } else {
    p.text('MIND THE SHAFT', 0, 252, 31, neon[0])
  }
}
function horns(p: Pen, t: number) {
  const { path, oval, line, local, c } = p
  for (const dir of [-1, 1]) {
    local(0, 0, () => {
      c.scale(dir, 1)
      path('M20 -28Q68 -52 54 -83Q98 -42 56 -6Z', '#ff1858', ink, 5)
      path('M6 -5L46 -22Q37 17 6 -5Z', '#fff22a', ink, 4)
    })
  }
  path('M-51 9Q0 24 51 9Q0 86 -51 9Z', '#fff9cd', ink, 5)
  line('M-29 17L-18 25L-10 18L0 29L10 18L18 25L28 17', ink, 3)
  oval(0, 35, 12, 12 + 6 * Math.sin(t * 9), '#ff0c61', ink, 3)
}
function ride(p: Pen, v: FortuneView, u: number, t: number) {
  if (t) {
    for (const x of [-188, 188]) {
      pyro(p, x, 134, t, 2.4)
    }
  }
  const arc = Math.PI / 6
  p.local(0, 27, () => {
    p.oval(0, 0, 200, 200, '#de0c31', gold, 6)
    p.local(0, 0, () => {
      p.c.rotate((Math.PI * 8 - arc * v.path[0]) * (1 - (1 - u) ** 3))
      for (const [i, n] of v.prizes.entries()) {
        p.path('M-49 -182Q0 -195 49 -182L0 0Z', i % 2 ? '#a21144' : '#39176d', gold, 3)
        p.text(`${n}×`, 0, -122, 27, paper)
        p.c.rotate(arc)
      }
    })
    p.oval(0, 0, 72, 72, '#e11635', ink, 8)
    horns(p, t)
    for (const color of neon) {
      p.path('M-21 -197H21L0 -156Z', color, ink, 5)
      p.oval(0, -211, 20, 20, ink, color, 2)
      p.text('♛', 0, -200, 32, color)
      p.c.rotate((Math.PI * 2) / 3)
    }
  })
}
function cabaret(p: Pen, t: number) {
  const { oval, path, line, local, text, gradient } = p
  local(0, -24, () => {
    p.c.rotate(0.12 * Math.sin(t))
    const skin = gradient(-65, 76, '#ffc4c6', '#ff9399', '#e44977')
    for (const dir of [-1, 1]) {
      local(0, 0, () => {
        p.c.scale(dir, 1)
        path('M0 -63L75 -76Q80 -47 111 -18Q154 28 110 67Q73 105 0 66Z', skin, ink, 8)
        line('M93 -9Q133 18 105 47', '#ffe0c0', 6)
        for (let i = 0; i < 3; i += 1) {
          const x = 150 + Math.sin(t) * 8
          line(`M${x} ${i * 26 - 36}l25 ${(i - 1) * 15}`, gold, 8)
        }
      })
    }
    path('M-87 -60Q0 -18 87 -60L97 -39Q23 -16 8 25L0 66L-7 24Q-24 -16 -97 -39Z', '#ff0879', ink, 6)
    line('M0 10Q-9 36 0 65', ink, 7)
    text('♥', 0, -5, 32, paper)
    oval(62, 23, 30, 30, ink, gold, 4)
    text('18+', 62, 31, 24, paper)
    text('★', -62, 33, 39, '#ed135e')
  })
}
function slap(p: Pen, t: number) {
  const beat = t % 0.53
  const side = Math.floor(t / 0.53) % 2 ? 1 : -1
  const recoil = Math.sin(Math.min(1, beat / 0.26) * Math.PI)
  p.local(side * recoil * 12, 0, () => {
    p.c.scale(1.1 + recoil * 0.16, 1.14 - recoil * 0.15)
    cabaret(p, t * 10)
  })
  if (!t) {
    return
  }
  p.local(-side * 237, -34, () => {
    p.c.scale(side, 1)
    p.c.rotate(-Math.sin((beat / 0.53) * Math.PI) * 1.3)
    p.line('M-18 0H82', ink, 24)
    p.line('M-18 0H82', gold, 12)
    p.box(45, -28, 95, 56, '#ac1433', ink, 6, 20)
    p.c.scale(side, 1)
    p.text('SLAP', side * 92, 8, 24, paper)
  })
  if (beat < 0.3) {
    spark(p, -side * 118, -34, 1.8, beat)
  }
}
function pick(p: Pen, hit: number, me: Player, t: number) {
  if (hit === 7) {
    p.local(0, -29, () => {
      p.c.scale(1.65, 1.65)
      horns(p, t)
      p.text('♛', 0, -54, 70, gold)
    })
  } else {
    cabaret(p, t * 5)
  }
  const prompt = me.pick < 0 ? 'PICK NOW' : 'LOCKED IN'
  tag(p, me.bets[hit] ? prompt : 'WATCHING', 160, paper)
}
export function special(p: Pen, v: FortuneView, reduce: boolean, me: Player) {
  const hit = wedges[v.wedge]
  const elapsed = (v.phase === 'pick' ? 10_000 : bonusTime) - v.remaining
  const t = reduce ? 0 : Math.max(0, elapsed / 1000)
  const u = reduce ? 1 : Math.min(1, t / 3.4)
  p.local(0, 0, () => {
    const zoom = reduce ? 1 : 1 - 0.32 * Math.max(0, 1 - t / 0.32) ** 3
    p.c.scale(zoom, zoom)
    marquee(p, hit, t)
    if (v.phase === 'pick') {
      pick(p, hit, me, t)
    } else if (hit === 4) {
      toss(p, v, u)
    } else if (hit === 5) {
      drop(p, v, u, t)
    } else if (hit === 7) {
      ride(p, v, u, t)
    } else {
      slap(p, t)
      const prize = me.pick >= 0 ? `${v.prizes[me.pick]}×` : 'REVEAL'
      tag(p, prize, 161)
      p.text('KISS MY ASSETS', 0, 244, 28, neon[0])
    }
  })
}
