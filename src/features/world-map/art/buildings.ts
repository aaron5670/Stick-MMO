import type Phaser from 'phaser'
import type { buildings } from '../../../core/city/districts.ts'
import type { Pen } from '../../../core/ink.ts'
import { brass, cream, ink } from '../../../core/ink.ts'
import { cutout } from '../life/machinery.ts'
import estates from './estates.png'
import fixtures from './fixtures.png'
import neon from './neon.png'
import north from './north.png'
import vice from './vice.png'

// Keep the side edges flush with the solid block on the street.
function block({ box, line, gradient }: Pen, w: number, h: number, paint: string) {
  box(0, -h - 22, w, 22, gradient(-h - 22, -h, '#443e4b', '#83757b'), ink, 1.5)
  line(`M2 -${h + 20}h${w - 4}`, cream, 1.2)
  for (const x of [w * 0.19, w * 0.76]) {
    box(x - 6, -h - 17, 12, 10, '#918887', ink, 0.8, 1)
    for (const dy of [10, 12, 14]) {
      line(`M${x - 4} -${h + dy}h8`, ink, 0.75)
    }
  }
  box(0, -h, w, h, paint, ink, 1.5)
  box(-3, -h - 3, w + 6, 7, cream, ink, 1.25)
  box(0, -7, w, 7, '#705251')
}

function brick({ line }: Pen, w: number, h: number) {
  for (let y = -h; y < -7; y += 5) {
    line(`M1 ${y}h${w - 2}`, '#4e223840', 0.5)
    for (let x = 3 + (y % 2) * 6; x < w; x += 12) {
      line(`M${x} ${y}v5`, '#4e223840', 0.5)
    }
  }
}
function row(p: Pen, colors: string[], width: number, height: number) {
  const { box, line, local, gradient, path, oval } = p
  const w = width / colors.length
  for (const [i, tint] of colors.entries()) {
    local(i * w, 0, () => {
      const h = height + (i % 2) * 18
      block(p, w, h, tint)
      path(`M0 -${h}h10v-10h10v-12h${w - 40}v12h10v10h10`, tint, cream, 3)
      oval(w / 2, -h - 9, 4, 4, cream)
      for (const x of [w * 0.27, w * 0.73]) {
        for (let y = -55; y > -h + 25; y -= 34) {
          box(x - 8, y - 23, 16, 23, gradient(y - 23, y, '#355579', '#fcd56f'), ink, 1.6)
          line(`M${x} ${y}v-23M${x - 8} ${y - 15}h16`, cream)
          box(x - 10, y, 20, 3, cream)
        }
      }
      box(6, -41, w - 12, 41, '#533438')
      box(9, -36, w * 0.4, 33, gradient(-36, -3, '#ec8024', '#fff3ac'))
      box(w * 0.61, -36, w * 0.24, 36, '#653928', ink, 1.2)
      box(w * 0.61 + 2, -30, w * 0.24 - 4, 17, '#9ddced')
      oval(w * 0.61 + 3, -9, 1.4, 1.4, brass, ink, 0.5)
      line('M12 -16l12 -15M18 -14l10 -12', '#ffffff85', 1.8)
      for (let j = 0; j < 8; j += 1) {
        box((j * w) / 8, -47, w / 8, 12, j % 2 ? cream : tint, ink, 0.5, 1.4)
      }
    })
  }
}
function shops(p: Pen) {
  p.box(0, -166, 255, 25, '#4e4753')
  row(p, ['#286a51', '#ef6441', '#ffa619', '#358eb5'], 255, 126)
}
function mill(p: Pen) {
  p.box(0, -195, 238, 25, '#4e4753')
  row(p, ['#8b5151', '#998875', '#607182'], 238, 155)
}

function fire(p: Pen) {
  const { box, oval, text, line } = p
  block(p, 196, 104, '#b94025')
  brick(p, 196, 101)
  box(12, -96, 172, 26, '#773227', cream, 1.4)
  text('FIRE STATION', 98, -77, 17, cream)
  for (const x of [18, 116]) {
    box(x, -60, 62, 60, '#211d28')
    box(x + 5, -46, 52, 43, '#e82c24', ink, 1.4, 4)
    box(x + 9, -43, 44, 21, '#5e8ca6', ink, 1.3, 2)
    box(x + 14, -50, 34, 4, '#ff664d')
    box(x + 3, -10, 56, 7, '#a5bac6')
    for (const offset of [13, 49]) {
      oval(x + offset, -16, 4, 4, cream)
    }
    line(`M${x + 23} -18h16m-16 4h16`, ink, 2)
  }
}
export function loadDistricts(scene: Phaser.Scene) {
  for (const [key, url] of Object.entries({ estates, fixtures, neon, north, vice })) {
    scene.load.image(`district-${key}`, url)
  }
}

// Individual frames are trimmed to the street edge, not the equal cells of the concept sheets.
const frames = {
  station: ['north', 29, 16, 715, 468],
  gables: ['north', 794, 44, 693, 439],
  arena: ['north', 48, 520, 675, 471],
  yard: ['north', 797, 520, 677, 475],
  casino: ['vice', 109, 0, 618, 487],
  pawn: ['vice', 940, 42, 382, 442],
  bar: ['vice', 194, 527, 416, 455],
  dive: ['vice', 856, 548, 522, 436],
  club: ['neon', 92, 6, 584, 491],
  motel: ['neon', 850, 55, 567, 443],
  chapel: ['neon', 182, 506, 403, 491],
  diner: ['neon', 816, 574, 616, 416],
  green: ['estates', 34, 28, 435, 294],
  rose: ['estates', 527, 46, 467, 275],
  yellow: ['estates', 1053, 50, 451, 269],
  blue: ['estates', 30, 362, 451, 275],
  awning: ['estates', 526, 358, 467, 277],
  aqua: ['estates', 1045, 368, 460, 267],
  gate: ['estates', 29, 654, 469, 346],
  pool: ['estates', 546, 736, 436, 230],
  palm: ['estates', 1142, 674, 269, 326],
  bike: ['fixtures', 29, 28, 456, 300],
  chopper: ['fixtures', 541, 28, 457, 300],
  police: ['fixtures', 1034, 38, 481, 284],
  car: ['fixtures', 60, 379, 386, 262],
  train: ['fixtures', 513, 395, 509, 240],
  containers: ['fixtures', 1096, 361, 375, 281],
  cafe: ['fixtures', 86, 683, 339, 324],
  laundry: ['fixtures', 525, 716, 485, 283],
  birds: ['fixtures', 1103, 699, 356, 301],
} as const

type Landmark = (typeof buildings)[number][0] | 'palm'
export function facade(scene: Phaser.Scene, key: Landmark, width: number, moving = false) {
  if (key === 'mill' || key === 'shops' || key === 'fire') {
    return { draw: { mill, shops, fire }[key], height: 220 }
  }
  const [sheet, x, y, w, h] = frames[key]
  const height = Math.round((width * h) / w)
  const draw = (p: Pen) => {
    const source = scene.textures.get(`district-${sheet}`).getSourceImage() as HTMLImageElement
    if (moving) {
      cutout(p, key, width)
    }
    p.c.drawImage(source, x, y, w, h, 0, -height, width, height)
    if (key === 'casino') {
      // The real glass panels slide over this lit recess.
      p.local(width / 2, 0, () => {
        p.box(-35, -62, 70, 62, p.gradient(-62, 0, '#1b1321', '#753337', '#ffad45'), brass, 2)
        p.path('M-34 0L-13 -21H13L34 0Z', '#af1328', brass)
        for (const side of [-1, 1]) {
          p.local(0, 0, () => {
            p.c.scale(side, 1)
            p.path('M34 -56L15 -47V-21L34 0Z', p.gradient(-56, 0, '#07332f', '#176252', '#082b2a'), brass)
            p.box(21, -41, 6, 14, cream, brass, 1, 3)
          })
        }
      })
    }
  }
  return { draw, height }
}
