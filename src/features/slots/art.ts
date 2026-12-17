import type { Pen } from '../../core/ink.ts'

const rim = '#381224'
const gold = '#ffcb47'
const light = '#fff5b4'
const mint = '#69ffd3'

function pig({ oval, path, line, gradient }: Pen) {
  for (const side of [-1, 1]) {
    path(`M${side * 9} -17l${side * 14} -6 -2 17Z`, '#ef6382', rim, 2.5)
  }
  oval(0, 0, 23, 20, gradient(-18, 20, '#ffc6ac', '#ff8591', '#d4345c'), rim, 2.5)
  for (const s of [-1, 1]) {
    oval(s * 9, -4, 5, 6, '#fff8df', rim, 1.5)
    oval(s * 8, -3, 2, 3, rim, '')
    line(`M${s * 4} -8l${s * 12} -6`, rim, 3)
  }
  oval(0, 8, 13, 8, '#ffb1ac', rim, 2)
  for (const x of [-5, 5]) {
    oval(x, 8, 2, 4, rim, '')
  }
}

export function symbol(p: Pen, id: number) {
  const { path, box, oval, line, gradient, text, c } = p
  if (id === 0) {
    c.rotate(-0.16)
    box(-18, -21, 36, 43, '#fff9d6', rim, 2.5, 2)
    line('M-12 -14H12M-12 -10H4M-12 13H10', '#ae8c66', 1.5)
    box(-22, -6, 44, 16, '#ffeaaa', '#b80c37', 2)
    text('IOU', 0, 7, 15, '#b80c37')
  } else if (id === 1) {
    c.rotate(0.45)
    box(-4, -24, 8, 37, '#e89744', rim, 2, 3)
    line('M-1 -21V1', '#ffe69a', 2)
    path('M-18 17Q-17 0 -6 0V-4H6V0Q17 0 18 17Z', gradient(0, 18, '#ff8752', '#f72e36', '#9f1237'), rim, 2)
    box(-21, 15, 42, 6, '#d4173b', rim, 2, 2)
    line('M-12 10Q-11 5 -7 4', light, 2)
  } else if (id === 2) {
    pig(p)
  } else if (id === 3) {
    const metal = gradient(-10, 22, light, gold, '#df6707', gold)
    box(-19, -22, 13, 26, gold, rim, 2, 2)
    box(-21, -23, 17, 5, light, rim, 2, 2)
    path('M-10 5H8L12 21H-15Z', metal, rim, 2)
    path('M-17 -4H22Q21 13 3 13Q-16 13 -17 -4Z', metal, rim, 2)
    oval(2, -4, 20, 6, light, rim, 2)
    oval(2, -4, 14, 3, '#894213', '')
    line('M-11 3L-6 7', light, 2)
  } else {
    path(
      'M-20 -21H21V-11Q6 4 5 22H-12Q-10 4 6 -9H-10V-4H-20Z',
      gradient(-20, 22, '#ff8b55', '#fe173b', '#ac0639'),
      rim,
      3
    )
    line('M-16 -12V-17H14L11 -14', light, 2)
  }
}

export const width = 308
export const height = 300
export const centers = [74, 154, 234]
export const lineY = 139
export const buttons = [
  { x: 14, w: 76, action: 'bet' },
  { x: 96, w: 116, action: 'spin' },
  { x: 218, w: 76, action: 'cash' },
] as const

export function cabinet(p: Pen, phase: number) {
  const { box, oval, gradient, line, path, text, local } = p
  const brass = gradient(4, 294, light, '#f68d0f', gold, '#a44703', light, '#df7008')
  box(4, 21, 300, 275, brass, rim, 4, 19)
  box(11, 28, 286, 260, '#350d21', rim, 2, 12)
  box(16, 43, 276, 237, gradient(53, 278, '#89122a', '#390c26', '#a81739'), gold, 1.5, 8)
  path('M25 51V23Q154 -16 283 23V51Z', gradient(6, 51, '#ff6640', '#c70b35', '#69051e'), rim, 4)
  line('M25 51V23Q154 -16 283 23V51Z', gold, 2)
  text('FLUSH FUNDS', 154, 45, 24, rim, 'Georgia')
  text('FLUSH FUNDS', 154, 43, 24, light, 'Georgia')
  for (const x of [30, 278]) {
    oval(x, 34, 21, 21, gold, rim, 2)
    local(x, 34, () => {
      p.c.scale(0.74, 0.74)
      pig(p)
    })
  }
  for (let i = 0; i < 17; i += 1) {
    const x = 58 + i * 12
    bulb(p, x, 10 + Math.round((154 - x) ** 2 / 1750), (i + phase) % 4 === 0)
  }
  for (const x of [11, 297]) {
    for (let i = 0; i < 11; i += 1) {
      bulb(p, x, 63 + i * 16, (i + phase) % 4 === 0)
    }
  }
  box(25, 57, 258, 33, '#08242c', rim, 3, 7)
  line('M154 61V86', '#2c6356', 1)
  box(27, 94, 254, 90, brass, rim, 3, 8)
  box(34, 99, 240, 80, gradient(99, 179, '#997455', '#fff7cc', '#fffef6', '#fff7cc', '#ae8660'), rim, 2, 4)
  p.c.save()
  p.c.setLineDash([3, 5])
  line('M36 139H272', '#c113333d', 1)
  p.c.restore()
  for (const x of [114, 194]) {
    line(`M${x} 99V179`, rim, 3)
  }
  for (const side of [1, -1]) {
    const x = 154 - 134 * side
    path(`M${x} 131l${side * 19} 8 ${-19 * side} 8Z`, '#ff1841', light, 2)
  }
  box(24, 190, 260, 32, '#200f24', '#db6b30', 1.5, 5)
  box(8, 229, 292, 60, brass, rim, 3, 9)
}

function bulb({ oval }: Pen, x: number, y: number, hot: boolean) {
  if (hot) {
    oval(x, y, 7, 7, '#fffc9266', '')
  }
  oval(x, y, 3, 3, hot ? '#fff' : '#ffe785', '#943723', 1)
}

export function display(p: Pen, balance: number, bet: number, win: number, message: string, busy: boolean) {
  const { text } = p
  text('CREDITS', 55, 77, 11, light)
  text('WIN', 179, 77, 11, light)
  text(String(balance), 115, 80, balance > 99_999 ? 12 : 19, mint, 'monospace')
  text(String(win), 237, 80, 19, gold, 'monospace')
  text(message, 154, 211, 14, win ? mint : light)
  controls(p, bet, busy, balance)
}
function controls({ box, gradient, text }: Pen, bet: number, busy: boolean, balance: number) {
  const label = balance ? 'SPIN' : 'BAILOUT'
  for (const { x, w, action } of buttons) {
    const spin = action === 'spin'
    const color = spin
      ? gradient(237, 278, '#ff7762', '#fc1840', '#a10032')
      : gradient(237, 278, '#287069', '#064347', '#032634')
    box(x, 240, w, 44, rim, rim, 2, 7)
    box(x, 236, w, 44, busy ? '#592438' : color, rim, 2, 7)
    box(x + 3, 239, w - 6, 37, '', spin ? '#ffbf6c' : '#5aa998', 1, 5)
    if (action === 'bet') {
      text('BET', x + 21, 262, 11, light)
      text(String(bet), x + 53, 264, 18, '#fff')
    } else if (spin) {
      text(busy ? 'ROLLING' : label, 154, 265, busy || !balance ? 18 : 22, '#fff9de')
    } else {
      text('CASH', x + w / 2, 256, 13, light)
      text('OUT', x + w / 2, 269, 13, light)
    }
  }
}
