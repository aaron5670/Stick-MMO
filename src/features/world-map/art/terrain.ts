import {
  bridges,
  buildings,
  canal,
  carpets,
  islands,
  palms,
  roads,
  ropes,
  wheel,
} from '../../../core/city/districts.ts'
import { bollards, depth, fountain, props } from '../../../core/city/rift-city.ts'
import { color as pocketColor, pockets } from '../../../core/city/roulette.ts'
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

function crossing({ box }: Pen, x: number, y: number) {
  box(x - 17, y - 34, 34, 68, '#45414a', '')
  for (let i = 0; i < 7; i += 1) {
    box(x - 13, y - 30 + i * 9, 26, 5, '#ffce2a', '')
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
  for (const [key, x, v, w] of buildings) {
    if (key === 'gate' || key === 'pool') {
      continue
    }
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
export function pipe({ box, oval, path, gradient }: Pen) {
  box(-26, -13, 52, 22, '#433844', ink, 1.5, 6)
  oval(0, 0, 20, 16, '#807479', ink, 1.5)
  oval(0, 0, 15, 12, '#231d24')
  path(
    'M-12 0Q-5 -7 12 0Q22 10 21 55L5 55Q7 19 -12 0',
    gradient(0, 55, '#02b3fc', '#85efff', '#fff'),
    '#beefff',
    1
  )
}
type Island = (typeof islands)[number]
type Deck = (typeof bridges)[number]

export function outline([x, y, u, v, r]: Island) {
  return `M${x + r} ${y}H${u - r}l${r} ${r}V${v - r}l-${r} ${r}H${x + r}l-${r} -${r}V${y + r}Z`
}

function cliffs({ path, line, local, gradient }: Pen, island: Island) {
  const [x, y, u, v, r] = island
  const edge = outline(island)
  local(0, 52, () => path(edge, gradient(y, v, '#84564b', '#332737'), ink, 3))
  for (let i = x; i < u; i += 24) {
    const b = v - Math.max(0, r - Math.min(i - x, u - i))
    const size = 46 + Math.round(34 * Math.abs(Math.sin(i * 13)))
    path(
      `M${i} ${b - 24}l22 4 3 ${size - 5} -9 18 -14 -7Z`,
      gradient(b - 4, b + size, '#906659', '#594555', '#30283f'),
      ink,
      1.3
    )
    line(`M${i + 4} ${b + 6}l2 ${size / 2} 7 11`, '#cf9b78', 2)
    path(`M${i + 21} ${b}l-9 24 4 20 6 -8Z`, '#281e3588', '')
  }
  path(edge, '#779926', ink, 28)
  path(edge, '#99c834', '#6b9124', 22)
  path(edge, '#a4ca4b', '#cce85a', 14)
  path(edge, '#c38d68', ink, 5)
}

// Railings stay on the lip outside the playable surface. Leave each stair mouth clear.
function promenade({ line, box, metal, oval, gradient }: Pen) {
  for (const [y, ...spans] of [
    [1090, [242, 668], [772, 813], [1054, 1416], [2680, 3324], [3428, 3854]],
    [1180, [242, 668], [772, 904], [3192, 3324], [3428, 3854]],
    [1450, [242, 668], [772, 904], [3192, 3324], [3428, 3854]],
    [1500, [1440, 1610], [2486, 2656]],
    [1770, [1700, 1996], [2100, 2396]],
    [2470, [150, 1416], [2680, 3946]],
  ] as const) {
    for (const [left, right] of spans) {
      const count = Math.ceil((right - left) / 54)
      const span = (right - left) / count
      for (let i = 0; i <= count; i += 1) {
        const x = left + i * span
        if (i < count) {
          line(`M${x} ${y - 10}q${span / 2} 7 ${span} 0`, '#823920', 2)
        }
        box(x - 1.6, y - 11, 3.2, 12, '#ffc251')
        metal(x, y - 12, 3.6)
      }
    }
  }
  for (const [x, y, tint] of [
    [1840, 1800, '#a4ed16'],
    [2260, 1800, '#ffb61d'],
    [604, 2501, '#ff4234'],
    [3090, 2501, '#91df2a'],
    [3630, 2501, '#00cbff'],
  ] as const) {
    const elbow = `M${x} ${y}h-60q-12 0 -12 -12v-15`
    line(elbow, ink, 16)
    line(elbow, '#935842', 12)
    line(elbow, '#dd9664', 4)
    oval(x, y, 21, 19, gradient(y - 17, y + 18, '#ffcf97', '#785048'), ink, 2)
    oval(x, y, 15, 13, '#231830')
    box(x - 9, y, 18, 85, gradient(y, y + 85, tint, tint, '#ffffff00'), '')
    line(`M${x - 4} ${y + 6}v50`, cream, 1.5)
  }
}

function park({ box, line, oval }: Pen, visible: (x: number, y: number, u: number, v: number) => boolean) {
  box(2600, 1600, 1440, 890, '#97bc49', '')
  for (let y = 1630; y < 2465; y += 30) {
    for (let x = 2610; x < 4020; x += 43) {
      if (!visible(x - 28, y - 20, x + 28, y + 20)) {
        continue
      }
      const u = x + 17 * Math.sin(y * x)
      const v = y + 12 * Math.cos(x + y)
      line(`M${u} ${v}l-2 -4 5 4 3 -6`, '#628b35', 1.6)
      oval(u - 4, v + 3, 4, 1.8, '#cae267', '')
    }
  }
  for (const path of [
    'M3376 1610 V1980 H2680 V2190 H3980 V1980 H3376',
    'M2602 2140H2680',
    'M3896 1610V1670H3980V1980',
  ]) {
    for (const [w, tint] of [
      [83, '#778b37'],
      [78, '#f1cd8d'],
      [62, '#f8dda3'],
    ] as const) {
      line(path, tint, w)
    }
  }
  oval(3302, 2095, 267, 119, '#f0c482', '#a99554', 4)
  oval(3302, 2095, 245, 110, '#ffdea6', '')
}

function streets(p: Pen) {
  const { line, c, local } = p
  c.lineCap = 'butt'
  for (const [w, color] of [
    [80, ink],
    [77, '#ffeccc'],
    [69, '#45414a'],
  ] as const) {
    for (const [x, y, u, v] of roads) {
      line(`M${x} ${y}L${u} ${v}`, color, w)
      if (x === u) {
        p.oval(x, y, w / 2, w / 2, color, '')
        p.oval(x, v, w / 2, w / 2, color, '')
      }
    }
  }
  local(0, 0, () => {
    c.setLineDash([14, 18])
    for (const [x, y, u, v] of roads) {
      line(`M${x} ${y}L${u} ${v}`, '#ffd12b', 3)
    }
  })
  c.lineCap = 'round'
  for (const [x, y] of [
    [316, 645],
    [608, 645],
    [1090, 645],
    [1360, 645],
    [2960, 645],
    [3450, 645],
    [3800, 645],
    [200, 1020],
    [720, 1020],
    [3376, 1020],
    [3896, 1020],
    [200, 1300],
    [720, 1300],
    [3376, 1300],
    [3896, 1300],
    [405, 2040],
    [830, 2040],
    [1210, 2040],
    [720, 1700],
    [200, 1700],
  ]) {
    crossing(p, x, y)
  }
}

function deck(p: Pen, [kind, x, y, u, v, r]: Deck) {
  const { box, local, line, gradient, path } = p
  if (kind === 'arch' || kind === 'road') {
    if (kind === 'arch') {
      local(x, y, () => {
        path('M0 0H410V197Q205 -73 0 197Z', gradient(0, 192, '#751b2c', '#e13428'), ink, 2)
        line('M1 191Q205 -77 409 191', '#ff6342', 6)
      })
    }
    box(x, y - r, u - x, r * 2, '#45414a', '')
    for (let i = x + 6; i < u - 18; i += 32) {
      box(i, y - 1.6, 15, 3.2, '#ffd12b', '')
    }
    return
  }
  const wood = kind === 'wood'
  const length = u - x + v - y
  local(x, y, () => {
    if (x === u) {
      p.c.rotate(Math.PI / 2)
    }
    const gap = length / Math.ceil(length / (wood ? 12 : 15))
    const paint = wood
      ? gradient(-r, r, '#8e4727', '#f8c064', '#fdd38c', '#af6234')
      : gradient(-r, r, '#625769', '#e3d3c5', '#a7a1aa', '#514959')
    for (let i = 0; i < length - 0.1; i += gap) {
      box(i, -r, gap, 2 * r, paint, ink, 1)
      line(`M${i + 2} ${-r + 3}v${2 * r - 6}`, cream, 1.4)
    }
    for (const side of [-1, 1]) {
      const edge = r * side
      const color = wood ? '#cd8032' : '#464152'
      line(`M0 ${edge}H${length}`, ink, 7)
      line(`M0 ${edge}H${length}`, color, 4)
      for (let i = 5; i < length; i += 46) {
        box(i - 4, edge - 6, 9, 12, color, ink, 1.3, 1)
        box(i - 4, edge - 5, 9, 6, '#ffd364', ink, 1, 1)
      }
    }
  })
}

function canalWater({ box, line, gradient }: Pen) {
  const [x, y, u, v] = canal
  box(x, y, u - x, v - y + 14, '#a46346', ink, 2)
  box(x + 6, y + 9, u - x - 12, v - y + 5, gradient(y, v, '#04608a', '#00d4dc', '#049bc1'), '#553745', 2)
  for (let i = y + 25; i < v; i += 10) {
    const offset = x + 100 + 77 * Math.sin(13 * i)
    line(`M${offset} ${i}h25m-34 0h4`, '#cdffffa0', 2)
  }
  box(x + 68, v, 100, 80, gradient(v, v + 80, '#1394dc', '#87eeff', '#fffa'), '')
  for (let i = x + 72; i < x + 166; i += 5) {
    line(`M${i} ${v}v${50 + 30 * Math.sin(i)}`, '#c7ffff', 1)
  }
}

function platforms({ box, line, path, text }: Pen) {
  // At the station the track terminates behind the ticket hall.
  for (let x = 668; x < 1145; x += 14) {
    box(x, 217, 7, 30, '#694740')
  }
  for (const y of [222, 240]) {
    line(`M668 ${y}h480`, '#545163', 4)
  }
  for (const x of [669, 1146]) {
    box(x - 3, 215, 6, 34, '#c4282a')
  }
  for (const x of [2820, 3650]) {
    const w = x === 2820 ? 402 : 234
    box(x, 150, w, 140, '#887771', '#453f48', 2)
    for (let i = 8; i < w - 9; i += 19) {
      path(`M${x + i} 280l7 -10h8l-7 10Z`, '#ffd44a', '')
    }
    line(`M${x + 6} 154h${w - 12}`, cream, 1)
  }
  box(3350, 212, 214, 77, '#59515a', ink)
  text('IMPOUND', 3457, 282, 13, '#ffe068')
  box(707, 1937, 288, 56, '#625b69', ink, 1)
  for (const x of [719, 812, 905]) {
    line(`M${x} 1937v56h81v-56`, '#ffe2b7', 1.5)
  }
  for (const x of [3566, 3655, 3744]) {
    line(`M${x} 834v90h82v-90`, '#956e58', 2)
  }
}

function plaza({ local, c, oval, line, text, path }: Pen) {
  local(...wheel, () => {
    c.scale(1, 0.5)
    oval(0, 0, 235, 235, '#fff6ca', ink, 3)
    oval(0, 0, 226, 226, '#2f2234', '#dc8b22', 6)
    const slice = (Math.PI * 2) / pockets.length
    const colors = { green: '#007452', red: '#c22632', black: '#242030' }
    for (const number of pockets) {
      c.rotate(slice)
      c.beginPath()
      c.arc(0, 0, 219, -Math.PI / 2 - slice / 2, -Math.PI / 2 + slice / 2)
      c.lineTo(0, 0)
      c.fillStyle = colors[pocketColor(number)]
      c.fill()
      line(`M0 0L${-219 * Math.sin(slice / 2)} ${-219 * Math.cos(slice / 2)}`, '#ffd571', 1.5)
      text(String(number), 0, -180, 21, cream)
    }
    oval(0, 0, 156, 156, '#49394a', '#ffbd44', 6)
    oval(0, 0, 131, 131, '#dfad72', cream, 4)
  })
  for (const [x, y, w] of carpets) {
    path(`M${x - w / 2} ${y}h${w}l7 34h-${w + 14}Z`, '#cb1336', '#ffba39', 2)
  }
  for (const [x, y, span] of ropes) {
    line(`M${x} ${y - 18}q${span / 2} 17 ${span} 0`, '#a41430', 3)
    for (const a of [x, x + span]) {
      line(`M${a} ${y - 19}v18`, '#754318', 4)
      oval(a, y - 20, 4, 4, '#ffb920')
      oval(a, y, 6, 2, '#fac551')
    }
  }
}

function clouds(
  { local, oval, gradient }: Pen,
  visible: (x: number, y: number, u: number, v: number) => boolean
) {
  for (let y = -300; y < 2820; y += 202) {
    for (let x = -270; x < 4400; x += 330) {
      if (!visible(x - 155, y - 130, x + 263, y + 90)) {
        continue
      }
      local(x + 95 * Math.sin(y), y + 60 * Math.sin(x), () => {
        for (const [a, b, r] of [
          [4, 0, 45],
          [55, -20, 61],
          [98, 0, 34],
          [136, 4, 19],
        ]) {
          oval(a, b, r, r * 0.54, gradient(b - 18, b + 19, '#fffef4', '#fff3d9', '#c8f6ff'), '')
        }
      })
    }
  }
}

export function terrain(p: Pen) {
  const { c, box, oval, local } = p
  const origin = c.getTransform().inverse().transformPoint({ x: 0, y: 0 })
  const visible = (x: number, y: number, u: number, v: number) =>
    u >= origin.x && v >= origin.y && x <= origin.x + 260 && y <= origin.y + 260
  clouds(p, visible)
  for (const island of islands) {
    const [x, y, u, v] = island
    if (visible(x - 18, y - 18, u + 18, v + 96)) {
      cliffs(p, island)
    }
  }
  for (const island of islands) {
    const [x, y, u, v] = island
    if (!visible(x, y, u, v)) {
      continue
    }
    local(0, 0, () => {
      c.clip(new Path2D(outline(island)))
      if (x === 2602 && y === 1610) {
        park(p, visible)
      } else {
        paving(p, x, y, u - x, v - y)
      }
    })
  }
  if (visible(810, 290, 1060, 1180)) {
    canalWater(p)
  }
  streets(p)
  promenade(p)
  for (const b of bridges) {
    if (visible(b[1] - 50, b[2] - 50, b[3] + 50, b[4] + 200)) {
      deck(p, b)
    }
  }
  // Open the rails where the north and south walks meet the casino stairs.
  for (const y of [645, 2140]) {
    box(2005, y - 40, 86, 80, '#b4a39a', ink, 1.5)
    box(2010, y - 35, 76, 70, '#e9d8bd', '#fff6e3', 2)
    for (const side of [-1, 1]) {
      box(2048 + side * 30 - 3, y - 28, 6, 56, '#b69265', '')
    }
  }
  plaza(p)
  details(p)
  local(0, 1390, () => court(p))
  for (const [x, y] of palms) {
    oval(x + 18, y + 4, 33, 12, shadow, '')
  }
  for (const [x, y] of bollards) {
    box(x, y - 11, 4, 13, '#24414a', ink, 0.8, 1)
    box(x - 1, y - 12, 6, 3, '#628b83', ink, 0.8, 1)
  }
  platforms(p)
}
