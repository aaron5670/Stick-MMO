import type Phaser from 'phaser'
import { nearCasino } from '../../core/city/casino.ts'
import { casinoDoor } from '../../core/city/districts.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { Pen } from '../../core/ink.ts'
import { brass, tools } from '../../core/ink.ts'
import type { StreetFrame } from '../../core/protocol.ts'
import { brassGlint } from './champagne.ts'

function glass({ c, box, line, gradient, path, local }: Pen, progress: number) {
  const opening = (1 - Math.cos(progress * Math.PI)) / 2
  const gap = 30 * opening
  c.clearRect(-38, -56, 76, 72)
  local(0, 0, () => {
    c.beginPath()
    c.rect(-34.5, -55, 69, 54.5)
    c.clip()
    for (const side of [-1, 1]) {
      local(side * gap, 0, () => {
        const x = side < 0 ? -34 : 0
        box(x, -56, 34, 55, gradient(-56, 0, '#614346', '#2a1c29'), brass, 1.2)
        line(`M${x + 4} -33l21 -20M${x + 4} -25l26 -24`, '#ffffff27', 3)
        line(`M${side * 6} -19v-12`, brass, 2.5)
        c.imageSmoothingEnabled = false
        brassGlint(c, Math.round(progress * 35), side * 6, -31, 16)
      })
    }
  })
  if (gap > 0) {
    const spread = gap * 1.22
    c.globalAlpha = opening
    path(`M-${gap} 0H${gap}L${spread} 15H-${spread}Z`, gradient(0, 15, '#ffcb65a6', '#ff9c2800'), '')
    c.globalAlpha = 1
  }
}

function occupied(feet: Point, view: StreetFrame) {
  if (view.hp !== 0 && nearCasino(...feet)) {
    return true
  }
  for (const [, x, y, riding] of view.nearby.values()) {
    if (!riding && nearCasino(x, y)) {
      return true
    }
  }
  return false
}

export function casinoDoors(scene: Phaser.Scene, signal: AbortSignal) {
  const key = 'casino-doors'
  const texture = scene.textures.createCanvas(key, 76 * 4, 72 * 4)
  if (!texture) {
    throw new Error('Cannot paint casino doors')
  }
  const pen = tools(texture.context)
  pen.c.scale(4, 4)
  pen.c.translate(38, 56)
  const [x, y] = casinoDoor
  scene.add
    .image(x, y - 20, key)
    .setScale(0.25)
    .setDepth(y + 0.5)
  signal.addEventListener('abort', () => scene.textures.remove(key), { once: true })
  let progress = 0
  glass(pen, progress)
  texture.refresh()

  return (dt: number, feet: Point, view: StreetFrame, reduced: boolean) => {
    const target = Number(!view.finale && occupied(feet, view))
    if (progress !== target) {
      const step = target ? dt / 0.32 : -dt / 0.46
      progress = reduced ? target : Math.max(0, Math.min(1, progress + step))
      glass(pen, progress)
      texture.refresh()
    }
    return progress === 1
  }
}
