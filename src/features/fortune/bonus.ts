import type { FortuneView } from '../../core/city/fortune.ts'
import { bonusTime, wedges } from '../../core/city/fortune.ts'
import type { Pen } from '../../core/ink.ts'

const gold = '#ffcf45'
const paper = '#fffad5'
const ink = '#1c082d'
const neon = ['#ff69ca', '#ffe260', '#5bfaff']
function toss(p: Pen, v: FortuneView, u: number) {
  const [n] = v.path
  for (const [i, price] of v.prizes.entries()) {
    const x = i ? 76 : -76
    p.text(i ? 'TAILS' : 'HEADS', x, 122, 22, neon[i])
    p.text(`${price}×`, x, 161, 34, paper)
  }
  const angle = (Math.PI * 10 + n * Math.PI) * (1 - (1 - u) ** 2)
  const face = Math.cos(angle) < 0 ? 1 : 0
  p.local(0, -6 - Math.sin(Math.PI * u) * 85, () => {
    p.c.scale(Math.max(0.05, Math.abs(Math.cos(angle))), 1)
    p.oval(0, 0, 96, 96, neon[face], ink, 8)
    p.oval(0, 0, 84, 84, ink, gold, 5)
    p.text(face ? 'TAILS' : 'HEADS', 0, -14, 26, neon[face])
    p.text(`${v.prizes[face]}×`, 0, 30, 44, paper)
  })
}
function drop(p: Pen, v: FortuneView, u: number) {
  const x = (row: number) => v.path[row] * 43 - row * 21.5
  const y = (row: number) => -163 + row * 32
  for (let row = 0; row < 8; row += 1) {
    for (let i = 0; i <= row; i += 1) {
      p.metal((i - row / 2) * 43, y(row) + 17, 6)
    }
  }
  for (const [i, n] of v.prizes.entries()) {
    const pos = (i - 4) * 43
    p.box(pos - 20, 110, 40, 41, i === v.path[8] && u >= 1 ? '#de1569' : ink, gold, 2, 7)
    p.text(String(n), pos, 138, 20, paper)
  }
  const step = Math.min(7, Math.floor(u * 8))
  const f = u * 8 - step
  const left = x(step)
  const cx = left + (x(step + 1) - left) * f
  const cy = y(step) + f * 32 - 13 * Math.sin(f * Math.PI)
  p.oval(cx, cy, 14, 14, p.gradient(cy - 13, cy + 13, paper, '#ff47a7', '#a20932'), ink, 3)
}
function ride(p: Pen, v: FortuneView, u: number) {
  const arc = Math.PI / 6
  p.local(0, 0, () => {
    p.c.rotate((Math.PI * 8 - arc * v.path[0]) * (1 - (1 - u) ** 3))
    for (const [i, n] of v.prizes.entries()) {
      p.path('M-42 -159Q0 -171 42 -159L0 0Z', i % 2 ? '#93154c' : '#3e158a', gold, 3)
      p.text(`${n}×`, 0, -103, 25, paper)
      p.c.rotate(arc)
    }
  })
  for (const color of neon) {
    p.path('M-19 -175H19L0 -143Z', color, ink, 4)
    p.text('♛', 0, -179, 40, color)
    p.c.rotate((Math.PI * 2) / 3)
  }
  p.oval(0, 0, 52, 52, ink, gold, 4)
  p.text('666', 0, 12, 35, '#ff4979')
}
type Player = FortuneView['seats'][number]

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
function pick(p: Pen, hit: number, me: Player, t: number) {
  if (hit === 7) {
    p.text('♛', 0, 12, 150, neon[0])
  } else {
    cabaret(p, t)
  }
  const prompt = me.pick < 0 ? 'PICK NOW' : 'LOCKED IN'
  p.text(me.bets[hit] ? prompt : 'WATCHING', 0, 128, 40, paper)
}
export function special(p: Pen, v: FortuneView, reduce: boolean, me: Player) {
  const hit = wedges[v.wedge]
  if (v.phase !== 'bonus' && v.phase !== 'pick') {
    return
  }
  const elapsed = bonusTime - v.remaining
  const u = reduce ? 1 : Math.min(1, elapsed / 3500)
  p.local(0, 0, () => {
    p.oval(0, 0, 247, 247, p.gradient(-225, 225, '#430241', ink, '#451266'), gold, 6)
    if (v.phase === 'pick') {
      pick(p, hit, me, reduce ? 0 : v.remaining / 100)
    } else if (hit === 4) {
      toss(p, v, u)
    } else if (hit === 5) {
      drop(p, v, u)
    } else if (hit === 7) {
      ride(p, v, u)
    } else {
      p.text('BOOTY CALL', 0, -143, 40, gold)
      cabaret(p, reduce ? 0 : elapsed / 75)
      const prize = me.pick >= 0 ? `${v.prizes[me.pick]}×` : 'REVEAL'
      p.text(prize, 0, 151, 64, paper)
    }
  })
}
