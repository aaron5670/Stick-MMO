import type { Pen } from '../../core/ink.ts'
import { pyro } from './effects.ts'

const ink = '#100824'
const gold = '#ffc643'
const neon = ['#ff388c', '#64f7ff', '#ffe361', '#ed6eff']
function tower(p: Pen, side: number, t: number, active: boolean) {
  const { c, box, oval, line, local, path, gradient } = p
  local(side * 315, -238, () => {
    c.scale(-side, 1)
    line('M-28 491V-23H26V491', ink, 12)
    for (let i = 0; i < 8; i += 1) {
      const y = i * 63
      const lit = active || (Math.floor(t * 4) + i) % 4 === 0
      box(-25, y - 22, 49, 59, '#260f42', gold, 2, 6)
      const tint = neon[i % 4]
      for (const x of [-10, 10]) {
        for (const dy of [-7, 11, 26]) {
          oval(x, y + dy, 6, 6, lit ? tint : '#863073', ink, 2)
        }
      }
    }
    for (const y of [0, 210]) {
      local(0, y, () => {
        c.rotate(-0.8 + 0.48 * Math.sin(t * 1.6 + y + side))
        path('M-14 3L-160 530H160L14 3Z', gradient(0, 490, '#fffebca8', '#ffe29726', '#ffb46f00'), '')
        box(-19, -24, 38, 33, ink, gold, 3, 7)
        oval(0, 6, 17, 7, '#fffcc9', gold, 3)
      })
    }
  })
}
export function studio(p: Pen, t: number, bonus: boolean, win: boolean) {
  const { oval, line, gradient } = p
  for (const side of [-1, 1]) {
    tower(p, side, t, bonus || win)
  }
  oval(0, 257, 354, 55, gradient(205, 305, '#ec3973', '#3d0833', '#11041a'), gold, 4)
  oval(0, 247, 340, 43, '#27112e', '#ff82bd', 4)
  for (let i = -6; i <= 6; i += 1) {
    line(`M${i * 25} 211L${i * 54} 296`, '#ef548555', 2)
  }
  if (win || bonus) {
    for (const side of [-1, 1]) {
      pyro(p, side * 303, 166, t, 1.9 + 0.3 * Math.sin(t * 7 + side))
    }
  }
}

function fan(p: Pen, i: number, t: number, loud: boolean) {
  const { oval, line, path, local, c } = p
  const raised = Math.sin(6 * t + i * 3)
  const trim = neon[i % 4]
  const y = 313 + Math.cos(i * 8) * 7 + (loud ? 12 : 5) * raised
  local(i * 39 - 333, y, () => {
    c.rotate(0.15 * raised)
    line('M0 10V32', ink, 24)
    if (i % 3 !== 0) {
      const dir = i % 2 ? 1 : -1
      const height = -(loud ? 45 : 24) + raised * 11
      line(`M0 19L${dir * 18} 8L${dir * 24} ${height}`, ink, 9)
      oval(dir * 24, height, 7, 9, ink, '')
      if (i % 3 === 1) {
        line(`M${dir * 24} ${height}v-15`, ink, 5)
      }
    }
    if (i % 5 === 1) {
      path('M-18 1L-30 -21L-10 -15L-15 -37L0 -23L9 -36L17 -14L26 -18L14 5Z', trim, ink, 4)
    }
    if (i % 5 === 2) {
      line('M-6 2Q-22 -51 -12 -32L0 -6L12 -32Q20 -39 7 3', ink, 7)
    }
    oval(0, 0, 17, 17, ink, trim, 2)
    oval(0, 3, 18, 16, ink, '')
  })
}
export function crowd(p: Pen, t: number, loud: boolean, bonus: boolean) {
  for (let i = 0; i < 18; i += 1) {
    // Leave the central prize plaque clear even at the top of a cheer.
    const center = bonus && i >= 3 && i <= 14
    p.local(0, center ? 26 : 0, () => fan(p, i, t, loud && !center))
  }
}
export function finale(p: Pen, t: number) {
  for (let i = 0; i < 54; i += 1) {
    const u = t - (i % 8) * 0.16
    if (u < 0 || u > 2.65) {
      continue
    }
    const side = i % 2 ? 1 : -1
    const x = side * (325 - (105 + ((i * 137) % 260)) * u)
    const y = 280 - (730 + ((i * 57) % 278)) * u + 418 * u * u
    p.local(x, y, () => {
      p.c.rotate(i + u * (4 + (i % 6)))
      if (i % 7 === 0) {
        p.path('M-27 -12Q0 -7 27 -12L7 15H-7Z', '#ff267c', ink, 3)
        p.text('♥', 0, 4, 14, '#fff')
      } else {
        p.c.scale(1, Math.cos(14 * u + i))
        p.box(-5, -10, 10, 20, neon[i % 4], '')
      }
    })
  }
}
