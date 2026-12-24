import type Phaser from 'phaser'
import { bridges, buildings, canal, islands, roads, wheel } from '../../../core/city/districts.ts'
import { bounds, cable, fountain } from '../../../core/city/rift-city.ts'
import type { Pen } from '../../../core/ink.ts'
import { cream, ink, tools } from '../../../core/ink.ts'
import { facade } from './buildings.ts'
import { outline } from './terrain.ts'

const decks = { arch: '#ff5441', road: '#ff5441', wood: '#ffc463', stone: '#fff2d6' }

function landmarks(scene: Phaser.Scene, p: Pen) {
  const { c, line, oval, local } = p
  const { from, to, sag } = cable
  local(0, 0, () => {
    c.setLineDash([35, 25])
    line(`M${from} Q${(from[0] + to[0]) / 2} ${(from[1] + to[1]) / 2 + 2 * sag} ${to}`, '#223444', 16)
  })
  for (const point of [from, to]) {
    oval(...point, 36, 36, '#ffcb39', ink, 15)
  }
  for (const [key, x, y, w] of buildings) {
    if (w < 140) {
      continue
    }
    const width = key === 'casino' ? w * 1.65 : w
    local(x + (w - width) / 2, y, () => facade(scene, key, width).draw(p))
  }
  oval(...fountain, 85, 52, '#18bbdf', cream, 16)
  oval(...wheel, 208, 98, '#a81f35', ink, 12)
  oval(...wheel, 138, 72, '#ffd077', cream, 10)
  oval(...wheel, 70, 40, '#18bbdf', cream, 10)
}

// The street renderer only retains on-screen chunks. Paint both scales directly from the city plan.
export function cityPlan(scene: Phaser.Scene, detailed: boolean) {
  const canvas = document.createElement('canvas')
  const scale = detailed ? 3 / 8 : 1 / 16
  canvas.width = bounds.width * scale
  canvas.height = bounds.height * scale
  const c = canvas.getContext('2d')
  if (!c) {
    throw new Error('Cannot draw Rift City map')
  }
  c.scale(scale, scale)
  const p = tools(c)
  const { box, line, path, gradient } = p
  box(0, 0, bounds.width, bounds.height, gradient(0, bounds.height, '#64d6f5', '#a0ecff'), '')
  // House Island has overlapping decks. Fill them together so there is no seam across the plaza.
  const land = islands.map(outline).join(' ')
  p.local(0, 36, () => path(land, '#684b52', ink, 12))
  line(land, ink, 24)
  path(land, gradient(0, bounds.height, '#fff0cf', '#efbc91'), '')
  for (const island of islands) {
    if (island[0] === 2602 && island[1] === 1610) {
      path(outline(island), '#abd25e', '')
    }
  }
  const [x, y, u, v] = canal
  box(x, y, u - x, v - y, '#079abc', ink, 12)
  for (const [a, b, d, e] of roads) {
    const road = `M${a} ${b}L${d} ${e}`
    line(road, '#504852', detailed ? 72 : 94)
    if (detailed) {
      p.local(0, 0, () => {
        c.setLineDash([32, 32])
        line(road, '#ffde6e', 9)
      })
    }
  }
  for (const [kind, a, b, d, e, r] of bridges) {
    const deck = `M${a} ${b}L${d} ${e}`
    const width = detailed ? r * 2 : 104
    line(deck, ink, width + 24)
    line(deck, decks[kind], width)
  }
  if (detailed) {
    landmarks(scene, p)
  }
  return canvas
}
