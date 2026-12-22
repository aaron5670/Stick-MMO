import type { Pen } from '../../core/ink.ts'

const black = '#12091d'
const pink = '#ff1589'
const gold = '#ffcf36'
const skin = '#ffe4f4'
const white = '#fff9ed'

// Draw the raised glove on a coarse grid so the knuckles read at floor scale too.
const glove = [
  '.....###.....',
  '....#www#....',
  '....#wws#....',
  '....#wws#....',
  '....#wws#....',
  '....#wws#....',
  '..###wws###..',
  '.#ww#wws#ww#.',
  '.#ws#wws#ws##',
  '##ws#sss#ws#w#',
  '#wwwwwws#ws#s#',
  '#wwssss#sss#s#',
  '#ws####ssssss#',
  '.#wssssssssr#',
  '..#ssssssrr#.',
  '...########..',
  '...#ggyggy#..',
  '...########..',
]

export function finger(p: Pen, x: number, y: number, k: number) {
  const tones: Record<string, string> = {
    '#': black,
    w: white,
    s: '#ffc7cc',
    r: '#bd457f',
    g: '#ffa31f',
    y: '#ffed60',
  }
  p.local(x, y, () => {
    p.c.scale(k, k)
    for (const [j, row] of glove.entries()) {
      for (const [i, tone] of [...row].entries()) {
        if (tone !== '.') {
          p.c.fillStyle = tones[tone]
          p.c.fillRect(i - 7, j - 18, 1.08, 1.08)
        }
      }
    }
  })
}

function face(p: Pen, color: string, dancer: boolean, shock: boolean) {
  const { oval, path, line, gradient } = p
  if (dancer) {
    path('M-16 -5Q-35 -49 -16 -37Q-8 -31 -7 -12Q3 -44 14 -35Q23 -30 5 -8Z', white, black, 2.4)
    line('M-14 -14L-20 -31M0 -13L9 -30', pink, 4)
  } else {
    path('M-16 4L-30 -4L-17 -5L-32 -19L-14 -14L-22 -30L-7 -19L-6 -36L3 -21L15 -30L10 -13Z', color, black, 2.5)
  }
  oval(0, 0, 18, 17, gradient(-15, 16, white, skin, '#d883c6'), black, 2.4)
  oval(-17, 5, 3, 5, '', gold, 2)
  if (shock) {
    for (const side of [-1, 1]) {
      oval(side * 7, -3, 6, 7, white, black, 1.8)
      oval(side * 6, -2, 2, 2, black, '')
    }
    oval(0, 9, 5, 6, black, '')
    return
  }
  if (dancer) {
    line('M-14 -6Q-8 1 -3 -5M3 -5Q8 1 14 -7M-10 -4l-3 2M10 -4l4 2', black, 2.6)
    path('M-8 3Q0 6 9 2Q3 19 -8 3', black, black, 2)
    oval(3, 10, 3.8, 5, pink, black, 1)
  } else {
    path('M-16 -5H17L14 3Q7 7 3 -2H0Q-5 10 -14 2Z', black, black, 2)
    line('M-10 1l4 -5M7 2l5 -6', color, 2)
    line('M-5 9Q3 12 11 5', black, 2.3)
    line('M7 9l17 6', black, 6)
    line('M7 9l17 6', '#c4833a', 3)
    oval(24, 15, 2, 2, '#ff4322', '')
  }
}

function legs(p: Pen, sway: number, dancer: boolean) {
  for (const side of [-1, 1]) {
    const knee = side * 16 + sway * 5
    const path = `M${side * 6} 0L${knee} 15L${side * 18} 33`
    p.line(path, black, 9)
    p.line(path, dancer ? '#da92b7' : '#ffc4db', 4)
    p.line(`M${knee} 15L${side * 18} 33l${side * 5} 1`, black, 7)
    if (dancer) {
      p.line(`M${side * 9 + sway * 2} 6l${-side * 4} 3`, pink, 4)
    }
  }
}

function costume(p: Pen, level: number, color: string) {
  const { box, path, text, line, gradient } = p
  path('M-10 -26L-8 -6Q0 5 9 -6L11 -26Z', gradient(-28, -2, white, '#db82be'), black, 2)
  if (level === 0) {
    path('M-15 -25L-6 -30L0 -16L7 -30L15 -25L10 -5H-11Z', '#351c42', black, 2)
    line('M-12 -26L-7 -18M11 -25L5 -17', color, 3)
    text('☠', 0, -7, 14, white)
  } else {
    text('♥', -5, -14, 9, pink)
    text('♥', 5, -14, 9, pink)
  }
  if (level < 2) {
    box(-13, -6, 26, 13, level === 0 ? '#281334' : white, black, 2, 3)
    text(level === 0 ? '◆' : '♥ ♥', 0, 4, 9, level === 0 ? gold : '#ee1458')
  } else if (level === 2) {
    path('M-13 -6L0 6L13 -6Z', pink, black, 2)
    text('♥', 0, 0, 6, white)
  } else {
    box(-26, -6, 52, 15, black, white, 1)
    text('CENSORED', 0, 5, 8, white, 'system-ui')
  }
}

// The revue fills vacant chairs. The hips rock independently of the planted boots.
function showgirl(p: Pen, sway: number) {
  const { path, oval, line, local } = p
  line('M24 -76V32', black, 6)
  line('M24 -76V32', gold, 3)
  line('M24 -76V32', white, 0.9)
  legs(p, sway, true)
  line('M0 -24L-19 -37L-21 -56M0 -25L15 -23L24 -42', black, 5)
  oval(24, -42, 4, 5, black, '')
  local(sway * 7, 0, () => {
    path(
      `M${-9 - sway * 7} -27Q-4 -14 -12 -6Q-22 8 0 7Q22 8 13 -6Q5 -15 ${9 - sway * 7} -27Z`,
      skin,
      black,
      2
    )
    path('M-13 -6Q0 1 13 -6L0 6Z', pink, black, 1.8)
    oval(-12, 0, 5, 5, white, black, 1.4)
    p.text('♥', 10, 3, 8, pink)
  })
  for (const side of [-1, 1]) {
    oval(side * 6, -21, 6, 6, black, black, 1)
    p.text('★', side * 6, -19, 7, gold)
  }
  local(sway * 3, -43, () => face(p, pink, true, false))
}

function devil(p: Pen, sway: number) {
  const { local, path, line, oval, gradient } = p
  legs(p, -sway, true)
  line('M-8 -24L-23 -17L-14 -7M7 -24L20 -19L31 -37', black, 6)
  finger(p, 31, -36, 1.3)
  local(-sway * 3, -43, () => {
    for (const side of [-1, 1]) {
      local(0, 0, () => {
        p.c.scale(side, 1)
        path('M7 -10Q23 -17 14 -33Q13 -21 1 -18Z', '#ff1c48', black, 2.4)
      })
    }
    oval(0, 0, 18, 17, gradient(-16, 16, white, skin, '#d883c6'), black, 2.4)
    path('M-17 -5H18L13 3Q7 7 3 -2H0Q-5 10 -14 2Z', black, black, 2)
    line('M-10 1l4 -5M7 2l5 -6', pink, 2)
    oval(-17, 5, 4, 6, '', gold, 2)
    path('M-6 5Q2 8 11 3Q0 21 -6 5', black, black, 1.5)
    oval(4, 11, 4, 5, pink, black, 1)
  })
  path('M-13 -27Q0 -20 13 -27L9 -8H-9Z', pink, black, 2)
  line('M-5 -22l10 5 -10 5M5 -22l-10 5 10 5', black, 1.5)
  local(8 * sway, -3 + 4 * sway * sway, () => {
    const blush = gradient(-10, 12, white, '#ffb3da', '#ef67ad')
    path('M0 -9C-24 -20 -27 17 -4 11L0 8C15 24 31 -10 8 -11Z', blush, black, 2.5)
    path('M-16 -8Q0 -4 16 -9L0 -1V7L-3 -1Z', pink, black, 1.8)
    p.text('♥', 10, 5, 10, pink)
    line('M-14 -2l3 -1', white, 2)
  })
}

export function toss(p: Pen, level: number, elapsed: number) {
  const u = elapsed / 1.6
  p.local(80 * u, -50 * Math.sin(u * Math.PI) - 25, () => {
    p.c.rotate(u * 9)
    p.c.globalAlpha = 1 - u
    if (level === 1) {
      p.path('M-10 -12L-23 -1L-14 3L-10 -3V13H10V-3L14 3L23 -1L10 -12L0 -5Z', '#621464', pink, 2)
      p.text('☠', 0, 8, 15, white)
    } else if (level === 2) {
      p.path('M-15 -9H15L18 10H3L0 4L-3 10H-18Z', white, black, 2)
      p.text('♥ ♥', 0, 4, 12, pink)
    } else {
      p.path('M-17 -10H17L4 10H-4Z', pink, black, 2)
      p.text('♥', 0, 1, 11, white)
    }
  })
}

interface Actor {
  chair: number
  elapsed: number
  level?: number
  lost: boolean
  size: number
  t: number
  x: number
  y: number
}

export function performer(p: Pen, { x, y, size, chair, level, t, lost, elapsed }: Actor) {
  const color = ['#f93da2', '#1bebff', '#c6ff40'][chair]
  const sway = Math.sin(t * 5 + chair * 2)
  const jump = lost ? Math.sin(Math.min(1, elapsed / 0.5) * Math.PI) * 16 : 0
  p.local(x, y, () => {
    p.c.scale(size, size)
    p.oval(0, 48, 38, 7, '#23062888', '')
    p.c.translate(0, 12 - jump)
    if (level === undefined) {
      if (chair === 2) {
        p.c.scale(-1, 1)
        devil(p, sway)
      } else {
        showgirl(p, sway)
      }
      p.text('♥', -29, -59 + sway * 6, 15, pink)
      p.text('♥', -39, -47 - sway * 5, 9, gold)
      return
    }
    legs(p, sway, false)
    const wave = lost ? -44 + sway * 8 : -15 + sway * 6
    p.line(`M-8 -24L-23 -17L-34 ${wave}M7 -24L23 -14L32 ${wave}`, black, 6)
    costume(p, level, color)
    p.local(sway * 3, -41, () => face(p, color, false, lost))
    if (lost && elapsed < 1.6) {
      toss(p, level, elapsed)
    }
  })
}
