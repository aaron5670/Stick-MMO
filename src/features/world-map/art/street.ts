import type { Pen } from '../../../core/ink.ts'
import { brass, cream, ink, shadow } from '../../../core/ink.ts'

export function fountain({ oval, box, gradient, path, line, metal, local }: Pen) {
  oval(12, 9, 79, 35, shadow, '')
  oval(0, 2, 76, 34, gradient(15, 37, '#e6bca4', '#9d6657'), ink, 1.5)
  for (let i = -6; i <= 6; i += 1) {
    const a = i * 0.24
    line(`M${76 * Math.sin(a)} ${34 * Math.cos(a) - 6}v8`, '#855550', 0.7)
  }
  oval(0, -6, 76, 34, '#f8e6d6', ink, 1.35)
  oval(0, -7, 74, 32, '#ffeede', '#fff', 1.2)
  oval(0, -6, 68, 28, gradient(-34, 20, '#0467b8', '#02bff5', '#4debf5'), '#8f5e54', 1.5)
  oval(0, -5, 62, 24, '', '#c5faff', 0.9)
  oval(4, -4, 36, 13, '#067eb9', '')
  for (const x of [-47, 47]) {
    oval(x, 0, 11, 4, '', '#fff', 1.6)
    oval(x, 0, 7, 2, '#b3ffff', '')
    for (const [w, color] of [
      [4, '#47bbff'],
      [2.6, '#a4f5ff'],
      [1.1, '#fff'],
    ] as const) {
      line(`M${x} 0q${x / 5} -67 ${-x / 2} -7`, color, w)
    }
  }
  box(-23, -20, 46, 22, gradient(-22, 3, '#fdf1da', '#a1664c'), ink, 1.3, 4)
  oval(0, 0, 23, 7, '#c38f6d', '')
  oval(0, -17, 24, 8, '#fff2d6', ink, 1.3)
  oval(0, -18, 18, 6, '#ac5d13', ink, 1.3)
  box(-17, -27, 34, 11, gradient(-27, -16, '#ffe068', '#bc610c'), ink, 1, 2)
  oval(0, -27, 17, 5, '#ffcb44')
  // A cast bronze runner in mid-stride.
  const runner =
    'M-5 -62L-19 -66L-28 -52M10 -77L-4 -57L-14 -48L-30 -54L-38 -41M-4 -57L15 -48L4 -28H15M3 -68L19 -61L32 -74'
  for (const [weight, color] of [
    [10, ink],
    [7.5, '#a3520b'],
    [5, gradient(-78, -30, '#ffde5e', '#f49913', '#ffd646')],
  ] as const) {
    line(runner, color, weight)
  }
  line('M-29 -56l15 5 10 -9 12 -17M3 -70l16 6 11 -11M0 -57l17 8-11 20', '#fff1a7', 1.2)
  metal(14, -89, 13)
  local(0, 15, () => {
    oval(0, 1, 9, 3, '', '#fff', 1)
    path('M-4 0 Q0 -26 4 0Z', '#94f6ff', '#fff', 1.2)
  })
}

export function lamp({ box, path, line, oval, gradient, metal, c }: Pen) {
  oval(3, 0, 10, 3, shadow, '')
  box(-4, -53, 8, 52, '#172a32', ink, 1.1, 2)
  box(-2, -47, 2, 45, '#53727a', '')
  for (const [h, w] of [
    [0, 8],
    [-6, 6],
    [-46, 7],
    [-50, 9],
  ]) {
    box(-w, h - 4, 2 * w, 5, '#21333a', ink, 1, 2)
    line(`M${-w + 1} ${h - 3}h${w}`, '#8ba3a3')
  }
  const g = c.createRadialGradient(0, -62, 3, 0, -62, 29)
  g.addColorStop(0, '#ffb300a6')
  g.addColorStop(1, '#ffd34400')
  oval(0, -62, 29, 29, g, '')
  path('M-7 -54L-11 -71H11L7 -54Z', gradient(-70, -54, '#ffc429', '#fffde3', '#ffce46'), ink, 1.6)
  line('M-5 -70L-3 -54M5 -70L3 -54', '#9b5210', 1.4)
  path('M-13 -70H13L9 -74L0 -81L-9 -74Z', '#263837', ink, 1.25)
  line('M-11 -72H11M-6 -54H6', brass, 1.4)
  metal(0, -81, 2.4)
}

function leaf({ oval, path }: Pen, x: number, y: number, r: number) {
  oval(x, y, r, r * 0.86, '#488023', '#263725', 1.4)
  path(
    `M${x - r * 0.96} ${y}q0 ${-r} ${r} ${-r * 0.84}q${r} 0 ${r * 0.9} ${r}q${-r * 0.28} ${-r * 0.29} ${-r * 0.48} 0q${-r * 0.4} ${-r * 0.37} ${-r * 0.87} ${r * 0.09}z`,
    '#90bd1e',
    ''
  )
  oval(x - r * 0.28, y - r * 0.51, r * 0.35, r * 0.18, '#d2e832', '')
}

export function tree(p: Pen) {
  const { oval, line } = p
  oval(4, 0, 28, 8, shadow, '')
  line('M0 0L-3 -41M-1 -16L-20 -44M-2 -25L17 -50', ink, 9)
  line('M0 0L-3 -41M-1 -16L-20 -44M-2 -25L17 -50', '#93512b', 6)
  line('M-2 -1L-4 -35M-4 -19L-19 -42', '#d58d46', 1.6)
  for (const [x, y, r] of [
    [-21, -45, 17],
    [17, -47, 19],
    [-6, -45, 19],
    [-19, -61, 16],
    [13, -64, 21],
    [-2, -73, 17],
    [0, -57, 16],
  ]) {
    leaf(p, x, y, r)
  }
}

export function flowers({ box, oval, local }: Pen) {
  local(0, 0, () => {
    box(-20, -14, 40, 14, '#daa78c')
    box(-25, -17, 5, 15, '#a97966')
    box(-22, -15, 44, 5, cream)
    for (let i = 0; i < 11; i += 1) {
      const x = -18 + i * 3.5
      const y = -18 - Math.cos(i * 4) * 2
      oval(x, y, 4.2, 5, '#529431', '#335119', 0.5)
      oval(x + 3, y + 2, 3, 3, '#83a82a', '')
      for (let j = 0; j < 5; j += 1) {
        oval(
          x + 1 + Math.cos(j * 1.257) * 2,
          y - 3 + Math.sin(j * 1.257) * 2,
          1.5,
          1.5,
          ['#f8404e', '#ffde2e', '#fffafa'][i % 3],
          '#b2351b',
          0.28
        )
      }
      oval(x + 1, y - 2, 1, 1, '#ffae00', '')
    }
  })
}
export function bench({ box, line, local }: Pen) {
  local(0, 0, () => {
    for (const x of [-17, 17]) {
      line(`M${x} 0v-19`, ink, 3)
    }
    for (const y of [-20, -15]) {
      box(-21, y, 42, 4, '#be6631', ink, 1, 1)
    }
    for (const x of [-11, 23]) {
      line(`M${x} 3v-8l-6 -4`, ink, 3)
    }
    for (let i = 0; i < 3; i += 1) {
      box(-21 + i * 2, -10 + i * 2, 42, 2.6, '#e68b39', ink, 0.7)
    }
    line('M-20 -19h40M-20 -8h40', '#ffd278')
  })
}

export function stall({ box, oval, local, path, line, gradient, text }: Pen) {
  local(0, 0, () => {
    path('M-29 1L-37 -4V-46L-29 -42Z', '#8a421c')
    box(-29, -42, 58, 43, '#74401d')
    box(-26, -38, 52, 21, '#472e2c')
    for (let i = 0; i < 8; i += 1) {
      box(i * 7 - 28, -12, 7, 11, i % 2 ? '#bb682d' : '#d68436', '#6e361e', 0.5)
      for (let j = 0; j < 3; j += 1) {
        const x = i * 7 - 25 + j
        const y = -15 - j * 3
        oval(x, y, 3.8, 3.5, ['#ed5134', '#fece2c', '#88cb30'][Math.floor(i / 3)], ink, 0.6)
        oval(x - 1, y - 1, 1, 1, cream, '')
      }
    }
    box(-31, -14, 62, 3, '#eda846')
    for (const x of [-27, 0, 27]) {
      box(x - 1, -30, 2, 17, '#eb9345', ink, 0.65)
    }
    box(-11, -11, 22, 10, '#233c3b', cream, 0.8, 1)
    text('FRESH', 0, -4, 5, cream)
    for (let i = 0; i < 9; i += 1) {
      const x = i * 7 - 31
      path(
        `M${x} -48h7l4 14v4q-3.5 5 -7 0v-4Z`,
        i % 2 ? gradient(-48, -29, '#fff', '#ffedc8') : gradient(-48, -29, '#ff6551', '#df192c'),
        '#733522',
        0.65
      )
    }
    line('M-27 -34h63', '#7e211d', 0.8)
  })
}

export function tower({ box, line, text }: Pen) {
  for (const side of [-1, 1]) {
    const frame = `M${side * 23} 0L${side * 15} -77L${-side * 20} -13L${side * 16} -45`
    line(frame, ink, 6)
    line(frame, '#687384', 3)
  }
  box(-32, -82, 64, 15, '#34303a')
  text('CABLE CAR', 0, -71, 8, cream)
  box(-27, -12, 54, 13, '#887571')
  box(-30, -14, 60, 5, '#f6d5aa')
}
