import type Phaser from 'phaser'
import type { Point } from '../../../core/city/rift-city.ts'
import {
  avenue,
  boardwalk,
  buildings,
  cable,
  depth,
  fountain,
  ground,
  props,
  spillway,
  westEdge,
} from '../../../core/city/rift-city.ts'
import type { Pen } from '../../../core/ink.ts'
import { tools } from '../../../core/ink.ts'
import { arena, casino, diner, fire, mill, shops, station, yard } from './buildings.ts'
import { bench, flowers, lamp, fountain as runner, stall, tower, tree } from './street.ts'
import { arch, pipe, rail, rope, terrain } from './terrain.ts'

type Draw = (pen: Pen) => void
type Rect = readonly [left: number, top: number, width: number, height: number]
interface Part {
  at: Point
  draw: Draw
  frame: Rect
  key: string

  z: number
}

const facades = { arena, casino, diner, station, shops, yard, fire, mill }
const street = { lamp, stall, flowers, bench, tree, tower }
function parts() {
  const list: Part[] = []
  for (const [key, x, v, w] of buildings) {
    list.push({
      key,
      at: ground(x, v),
      frame: [-8, -249, w + 16, 270],
      draw: facades[key],
      z: v,
    })
  }
  for (const [name, positions] of Object.entries(props)) {
    const key = name as keyof typeof props
    for (const [x, v] of positions) {
      list.push({ key, at: ground(x, v), frame: [-45, -100, 90, 120], draw: street[key], z: v })
    }
  }
  list.push(
    { key: 'runner', at: fountain, frame: [-85, -110, 175, 155], draw: runner, z: depth(fountain) },
    { key: 'pipe', at: spillway, frame: [-32, -20, 64, 185], draw: pipe, z: 1150 }
  )
  for (const [key, v, draw] of [
    ['arch', avenue - 34, arch],
    ['rail', avenue + 34, rail],
    ['rear', boardwalk - 18, rope],
    ['front', boardwalk + 18, rope],
  ] as const) {
    list.push({
      key,
      at: ground(westEdge, v),
      frame: [-5, -140, 422, 160],
      draw,
      z: v,
    })
  }
  const { from, to, sag } = cable
  const w = to[0] - from[0]
  const h = to[1] - from[1]
  list.push({
    key: 'wire',
    at: from,
    frame: [-6, -15, w + 12, h + sag + 20],
    draw: ({ line }) => {
      for (const y of [0, -5]) {
        line(`M0 ${y}q${w / 2} ${h / 2 + 2 * sag} ${w} ${h}`, '#1c2435', 1.8)
      }
    },
    z: 450,
  })
  return list
}

// Cache visible vector paintings in Phaser textures. Ground is split into chunks
// so a bigger island does not require a bigger canvas or a full-world raster.
const tile = 256
function groundTile(x: number, y: number): Part {
  return {
    key: `paving-${x}-${y}`,
    at: [x, y],
    // Paint actual neighbouring terrain into the gutter. Fractional camera transforms
    // can otherwise expose the sky between separately sampled canvas images.
    frame: [-1, -1, tile + 2, tile + 2],
    z: -1,
    draw: (p) => {
      p.c.fillStyle = '#76dbfa'
      p.c.fillRect(-1, -1, tile + 2, tile + 2)
      p.c.translate(-x, -y)
      terrain(p)
    },
  }
}
export function scenery(scene: Phaser.Scene, signal: AbortSignal) {
  const objects = parts()
  const camera = scene.cameras.main
  const active = new Map<Part, Phaser.GameObjects.Image>()
  const tiles = new Map<string, Part>()
  const textures = new Set<string>()
  // Only the local player gets a silhouette behind scenery. Never fade an entire building.
  const masks = new Map<string, ImageData>()
  signal.addEventListener(
    'abort',
    () => {
      for (const key of textures) {
        scene.textures.remove(key)
      }
    },
    { once: true }
  )
  function create(part: Part) {
    const {
      key,
      frame: [left, top, w, h],
      at,
      draw,
      z,
    } = part
    const textureKey = `rift-${key}`
    const scale = Math.min(5, Math.max(3, Math.ceil(camera.zoom)))
    if (!scene.textures.exists(textureKey)) {
      const tex = scene.textures.createCanvas(textureKey, Math.ceil(w * scale), Math.ceil(h * scale))
      if (!tex) {
        throw new Error(`Cannot paint ${key}`)
      }
      const c = tex.context
      c.scale(scale, scale)
      c.translate(-left, -top)

      draw(tools(c))
      tex.refresh()
      if (key in street || key === 'runner') {
        const sample = document.createElement('canvas')
        sample.width = w
        sample.height = h
        const context = sample.getContext('2d')
        if (context) {
          context.drawImage(tex.canvas, 0, 0, w, h)
          masks.set(key, context.getImageData(0, 0, w, h))
        }
      }
      textures.add(textureKey)
    }
    const image = scene.add
      .image(at[0] + left, at[1] + top, textureKey)
      .setOrigin(0)
      .setDepth(z)
    image.setScale(w / image.width, h / image.height)
    active.set(part, image)
    return image
  }
  function updateTiles(visible: (part: Part) => boolean, x: number, y: number, dx: number, dy: number) {
    for (const [part, image] of active) {
      if (!visible(part)) {
        const name = image.texture.key
        image.destroy()
        active.delete(part)
        if (tiles.delete(part.key)) {
          scene.textures.remove(name)
          textures.delete(name)
        }
      }
    }
    for (let a = Math.floor((x - dx) / tile) * tile; a < x + dx; a += tile) {
      for (let b = Math.floor((y - dy) / tile) * tile; b < y + dy; b += tile) {
        if (!tiles.has(`paving-${a}-${b}`)) {
          const part = groundTile(a, b)
          tiles.set(part.key, part)
          create(part)
        }
      }
    }
  }
  return (focus: Point) => {
    const [x, y] = focus
    const dx = camera.displayWidth / 2 + 8
    const dy = camera.displayHeight / 2 + 32
    const visible = (item: Part) => {
      const [u, v, w, h] = item.frame
      const a = item.at[0] + u
      const b = item.at[1] + v
      return a < x + dx && a + w > x - dx && b < y + dy && b + h > y - dy
    }
    updateTiles(visible, x, y, dx, dy)
    let obscured = false
    for (const obj of objects) {
      if (!visible(obj)) {
        continue
      }
      const image = active.get(obj) ?? create(obj)
      const mask = masks.get(obj.key)
      const px = Math.floor(x - image.x)
      const py = Math.floor(y - image.y)
      const behind =
        mask &&
        depth(focus) < obj.z &&
        px >= 0 &&
        px < mask.width &&
        [9, 20, 30].some((offset) => (mask.data[4 * ((py - offset) * mask.width + px) + 3] ?? 0) > 100)
      if (behind) {
        obscured = true
      }
    }
    return obscured
  }
}
