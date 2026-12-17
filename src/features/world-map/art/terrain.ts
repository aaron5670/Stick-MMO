import {
  avenue,
  boardwalk,
  bollards,
  buildings,
  depth,
  eastCrossing,
  eastEdge,
  fountain,
  islands,
  props,
  westCrossing,
  westEdge,
} from '../../../core/city/rift-city.ts'
import type { Pen } from '../../../core/ink.ts'
import { cream, ink, shadow } from '../../../core/ink.ts'

function paving({ box, line, c }: Pen, x: number, y: number, width: number, h: number) {
  c.save()
  c.beginPath()
  c.rect(x, y, width, h)
  c.clip()

  const inverse = c.getTransform().inverse()
  const low = inverse.transformPoint({ x: 0, y: 0 })
  const high = inverse.transformPoint({ x: c.canvas.width, y: c.canvas.height })
  const left = inverse.transformPoint({ x: 0, y: c.canvas.height }).x
  const right = inverse.transformPoint({ x: c.canvas.width, y: 0 }).x
  for (let v = Math.floor(low.y / 14) * 14; v < high.y; v += 14) {
    for (let u = Math.floor(left / 24) * 24; u < right; u += 24) {
      const tone = Math.abs(Math.sin(u * 337 + v * 113))
      box(
        u,
        v,
        24,
        14,
        ['#f2d5be', '#f5dac4', '#eecab1'][Number(tone >= 0.68) + Number(tone >= 0.94)],
        '#be9380',
        0.48
      )
      line(`M${u + 0.7} ${v + 13.6}v-13h23`, '#ffecdb', 0.48)
    }
  }
  c.restore()
}

function highway({ box, line }: Pen, x: number, y: number, w: number, crossings: number[] = []) {
  box(x, y - 38, w, 76, '#b19182', ink, 1)
  box(x, y - 34, w, 68, '#45414a', ink, 1.3)
  line(`M${x} ${y - 37}h${w}M${x} ${y + 36}h${w}`, '#fff3dc', 2)
  for (let i = x + 6; i < x + w - 20; i += 32) {
    if (crossings.some((center) => Math.abs(i + 7 - center) < 30)) {
      continue
    }
    box(i, y - 1.6, 15, 3.2, '#ffd12b', '')
  }
}
function crossing({ box }: Pen, x: number, y: number) {
  box(x - 17, y - 34, 34, 68, '#45414a', '')
  for (let i = 0; i < 7; i += 1) {
    box(x - 13, y - 30 + i * 9, 26, 5, '#ffce2a', '')
  }
}

function cliff(p: Pen, x: number, w: number, top: number, bottom: number) {
  const { box, line, gradient, path } = p
  const h = bottom - top
  box(x, top + 8, w, h + 280, gradient(bottom, bottom + 255, '#7f482b', '#281f2b'), ink, 2)
  for (let i = x; i < x + w - 36; i += 36) {
    path(`M${i} ${bottom}l12 107 17 42 -6 106h11l2 -255Z`, '#1b142951', '')
  }
  box(x, top + 9, w, h + 2, '#d78013', ink, 1.4)
  box(x, top, w, h, gradient(top, bottom, '#75ae30', '#add730'), ink, 1.4)
  for (let i = x + 12; i < x + w - 6; i += 21) {
    line(`M${i} ${bottom - 8}l-1 -4 3 3 2 -4`, '#53942a')
  }
  paving(p, x + 16, top + 18, w - 32, h - 40)
  const streets = x === eastEdge ? [eastCrossing, x + w - 222] : [x + 123, westCrossing]
  highway(p, x, avenue, w, streets)
  highway(p, x + 16, boardwalk, w - 32, streets)
  for (const i of streets) {
    crossing(p, i, avenue)
    crossing(p, i, boardwalk)
  }
}

function court({ box, oval, line }: Pen) {
  box(423, 977, 199, 97, '#c55836', ink, 1.6)
  box(428, 981, 189, 89, '#ef7443', cream, 1.5)
  oval(523, 1030, 28, 15, '', cream, 1.3)
  line('M523 981v89M429 1006h40v40h-40M617 1006h-40v40h40', cream, 1.4)
  line('M525 992v-52', ink, 4)
  box(504, 938, 42, 27, '#fef4eb', ink, 2)
  box(515, 946, 20, 13, '', '#c53d2b', 2)
  oval(525, 963, 10, 3, '', '#d92b23', 2.2)
}

function details({ local, oval, path, line, box, gradient }: Pen) {
  for (const [, x, v, w] of buildings) {
    path(`M${x} ${v}l28 13h${w}l-28 -44Z`, shadow, '')
    box(x, v, w, 9, gradient(v, v + 9, '#52213855', '#44233400'), '')
  }
  for (const [x, y] of props.stall) {
    path(`M${x - 29} ${y}l17 9h58l-17 -12Z`, shadow, '')
  }
  for (const [x, y] of [...props.bench, ...props.flowers]) {
    path(`M${x - 20} ${y}l12 6h40l-12 -9Z`, shadow, '')
  }
  for (const [x, y] of props.tree) {
    oval(x + 21, y + 6, 30, 11, shadow, '')
  }
  for (const [x, y] of props.lamp) {
    line(`M${x} ${y}l31 12`, shadow, 3)
    oval(x + 32, y + 13, 5, 3, shadow, '')
  }
  local(fountain[0], depth(fountain), () => {
    for (const [r, color] of [
      [99, '#a57769'],
      [98, '#ffefd2'],
      [95, '#be7955'],
      [92, '#ffedcb'],
      [90, '#df9f7b'],
      [89, '#ecc6ab'],
    ] as const) {
      oval(0, 0, r, r * 0.49, color, '')
    }
    for (let n = 0; n < 40; n += 1) {
      const a = (n * Math.PI) / 20
      line(
        `M${89 * Math.cos(a)} ${43.61 * Math.sin(a)}l${10 * Math.cos(a)} ${4.9 * Math.sin(a)}`,
        '#9b6157',
        0.56
      )
    }
  })
  for (const x of [128, 528, 741, 1330, 1565, 1897]) {
    for (const y of [620, 997]) {
      box(x, y, 20, 7, '#5e5960', '#231d2b', 0.8, 1)
      for (let j = 2; j < 20; j += 3) {
        line(`M${x + j} ${y + 1}v5`, '#201e28', 1.25)
      }
    }
  }
}
export function terrain(p: Pen) {
  const { local, box, path, oval, line, gradient } = p
  for (let y = -300; y < 1500; y += 202) {
    for (let x = -270; x < 2400; x += 330) {
      local(x + 95 * Math.sin(y), y + 60 * Math.sin(x), () => {
        for (const [a, b, r] of [
          [4, 0, 45],
          [55, -20, 61],
          [98, 0, 34],
          [136, 4, 19],
        ]) {
          oval(a, b, r, r * 0.44, gradient(b - 18, b + 19, '#fff', '#c8f6ff'), '')
        }
      })
    }
  }

  for (const [x, w, top, bottom] of islands) {
    cliff(p, x, w, top, bottom)
  }
  details(p)
  local(0, 100, () => court(p))
  for (const [x, y] of bollards) {
    box(x, y - 11, 4, 13, '#24414a', ink, 0.8, 1)
    box(x - 1, y - 12, 6, 3, '#628b83', ink, 0.8, 1)
  }
  path('M830 645H1240V853Q1035 560 830 853Z', '#aa2625', ink, 2)
  line('M830 843Q1035 557 1240 843', '#ff4832', 7)
  highway(p, westEdge - 5, avenue, eastEdge - westEdge + 10)
  for (let i = 0; i < 10; i += 1) {
    const x = westEdge + 41 * i
    path(`M${x} 680v${105 - Math.sin(i * 0.32) * 89}l41 -${14 * Math.cos(i * 0.32)}V680Z`, '#4e142629', '')
    line(`M${x} 680v${110 - Math.sin(i * 0.32) * 89}`, '#771e25', 1.3)
  }
  for (let x = 812; x < 1256; x += 8) {
    const y = boardwalk
    box(x, y - 18, 8, 36, gradient(y - 18, y + 18, '#ad6437', '#f2bf75', '#a5602d'), ink, 0.85)
    line(`M${x + 2} ${y - 15}v25`, '#ffe7a7', 0.8)
  }
}
export function arch({ path, line, box, gradient }: Pen) {
  for (let x = 26; x <= 384; x += 26) {
    const h = (4 * 119 * x * (410 - x)) / (410 * 410)
    box(x, -h, 3, h, '#d8392e', ink, 0.9)
  }
  path('M0 0Q205 -252 410 0H398Q205 -219 12 0Z', gradient(-148, 0, '#ff794f', '#f42e21', '#b51a24'), ink, 1.6)
  line('M3 0Q205 -247 407 0', '#ffb278', 2)
  for (let x = 0; x < 410; x += 5) {
    box(x, -18, 1.7, 18, '#d43021', ink, 0.45)
  }
  box(0, -19, 410, 3, '#ff6342')
  box(0, -6, 410, 8, '#e63122', ink, 1.2)
  for (let x = 0; x < 410; x += 26) {
    box(x - 1, -22, 5, 24, '#c3241e')
    box(x - 2, -23, 7, 3, '#ff7041')
    line(`M${x} -19v14`, '#ff916a')
  }
}
export function rail({ box, line }: Pen) {
  for (let x = 1; x < 410; x += 5) {
    box(x, -13, 1.8, 13, '#df4425', ink, 0.5)
  }
  box(0, -16, 410, 4, '#ff5337')
  box(0, 0, 410, 8, '#d62424', ink, 1.3)
  for (let x = 0; x < 410; x += 26) {
    box(x - 1, -19, 5, 25, '#ea3429')
    box(x - 2, -20, 7, 3, '#ff6742')
    box(x, 2, 2, 2, '#671321', '')
  }
  line('M0 1H410M0 -15H410', '#ff9860')
}
export function rope({ line, box }: Pen) {
  for (let x = 0; x <= 410; x += 41) {
    box(x - 2, -29, 4, 31, '#8e552f')
    for (const dy of [-26, -24, -22, -9, -7]) {
      box(x - 3, dy, 6, 2, '#ffe79d', ink, 0.6, 1)
    }
    line(`M${x - 1} -20v9`, '#ffbb64')
    if (x < 410) {
      const d = `M${x} -24q21 9 41 0`
      line(`M${x} -8h41`, ink, 1.5)
      line(d, ink, 3.5)
      line(d, '#ecc480', 1.8)
    }
  }
}

export function pipe({ box, oval, path, gradient }: Pen) {
  box(-26, -13, 52, 22, '#433844', ink, 1.5, 6)
  oval(0, 0, 20, 16, '#807479', ink, 1.5)
  oval(0, 0, 15, 12, '#231d24')
  path(
    'M-12 0Q-5 -7 12 0Q22 10 21 160L5 160Q7 19 -12 0',
    gradient(0, 160, '#02b3fc', '#85efff', '#fff'),
    '#beefff',
    1
  )
}
