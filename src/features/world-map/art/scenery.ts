import type Phaser from 'phaser'
import { bridges, buildings, palms, wheel } from '../../../core/city/districts.ts'
import type { Point } from '../../../core/city/rift-city.ts'
import { cable, depth, fountain, ground, props, spillway } from '../../../core/city/rift-city.ts'
import type { Pen } from '../../../core/ink.ts'
import { tools } from '../../../core/ink.ts'
import { wind } from '../life/weather.ts'
import { facade } from './buildings.ts'
import { bench, flowers, lamp, fountain as runner, stall, tower, tree } from './street.ts'
import { arch, pipe, rail, terrain } from './terrain.ts'

type Draw = (pen: Pen) => void
type Rect = readonly [left: number, top: number, width: number, height: number]
interface Part {
  at: Point
  draw: Draw
  frame: Rect
  key: string
  mask?: Draw
  scale?: number
  z: number
}

const street = { lamp, stall, flowers, bench, tree, tower }
function parts(scene: Phaser.Scene) {
  const list: Part[] = []
  function addBuilding(key: Parameters<typeof facade>[1], x: number, y: number, w: number) {
    const { height, draw } = facade(scene, key, w, true)
    list.push({
      key: `${key}-${w}`,
      at: ground(x, y),
      frame: [-5, -height - 4, w + 10, height + 12],
      draw,
      mask: key === 'pool' || key === 'yard' ? facade(scene, key, w).draw : undefined,
      scale: 2,
      z: y,
    })
  }
  for (const [key, x, y, w] of buildings) {
    addBuilding(key, x, y, w)
  }
  for (const [x, y] of palms) {
    addBuilding('palm', x - 45, y, 90)
  }
  for (const [name, positions] of Object.entries(props)) {
    const key = name as keyof typeof props
    for (const [x, v] of positions) {
      list.push({ key, at: ground(x, v), frame: [-45, -100, 90, 120], draw: street[key], z: v })
    }
  }
  list.push(
    { key: 'runner', at: fountain, frame: [-85, -110, 175, 155], draw: runner, z: depth(fountain) },
    { key: 'runner', at: wheel, frame: [-85, -110, 175, 155], draw: runner, z: depth(wheel) },
    { key: 'pipe', at: spillway, frame: [-32, -20, 64, 185], draw: pipe, z: spillway[1] }
  )
  for (const [kind, x, y, endX, , r] of bridges) {
    if (kind !== 'arch' && kind !== 'road') {
      continue
    }
    for (const [key, v, paint] of [
      ['arch', y - r, arch],
      ['rail', y + r, rail],
    ] as const) {
      list.push({
        key: `${key}-${endX - x}`,
        at: ground(x, v),
        frame: [-5, -140, endX - x + 12, 160],
        draw: (p) => {
          p.c.scale((endX - x) / 410, 1)
          paint(p)
        },
        z: v,
      })
    }
  }
  const { from, to, sag } = cable
  const span = to[0] - from[0]
  const h = to[1] - from[1]
  list.push({
    key: 'wire',
    scale: 1,
    at: from,
    frame: [-6, -15, span + 12, h + sag + 20],
    draw: ({ line }) => {
      for (const y of [0, -5]) {
        line(`M0 ${y}q${span / 2} ${h / 2 + 2 * sag} ${span} ${h}`, '#1c2435', 1.8)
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
      p.c.translate(-x, -y)
      terrain(p)
    },
  }
}
const parked = /^(?:car|bike|police|chopper)-/u
function animate(image: Phaser.GameObjects.Image, obj: Part, [x, y]: Point, t: number, alarm: boolean) {
  if (obj.key === 'tree' || obj.key === 'palm-90' || obj.key.startsWith('laundry-')) {
    const [u, v, w, h] = obj.frame
    image
      .setOrigin(-u / w, -v / h)
      .setPosition(...obj.at)
      .setRotation(wind(...obj.at, t) * 0.033)
  }
  if (obj.key.startsWith('train-')) {
    image.setY(obj.at[1] + obj.frame[1] + Math.sin(10 * t) * Math.max(0, Math.sin(t * 0.9)) * 1.2)
  }
  if (parked.test(obj.key)) {
    const shake = alarm && Math.hypot(x - obj.at[0] - obj.frame[2] / 2, y - obj.at[1]) < 170
    image.setY(obj.at[1] + obj.frame[1] + (shake ? Math.sin(24 * t) * 2 : 0))
  }
  if (obj.key === 'stall') {
    image.setScale(image.scaleX, (obj.frame[3] + wind(...obj.at, t) * 1.5) / image.height)
  }
}
export function scenery(scene: Phaser.Scene, signal: AbortSignal) {
  const objects = parts(scene)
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
  function rememberMask(part: Part, canvas: HTMLCanvasElement) {
    const {
      key,
      frame: [left, top, w, h],
    } = part
    if (!key.startsWith('paving-') && key !== 'wire') {
      const sample = document.createElement('canvas')
      sample.width = w
      sample.height = h
      const context = sample.getContext('2d')
      if (context) {
        // Use the intact crane and pool for the silhouette mask, including their moving cutouts.
        if (part.mask) {
          context.translate(-left, -top)
          part.mask(tools(context))
        } else {
          context.drawImage(canvas, 0, 0, w, h)
        }
        masks.set(key, context.getImageData(0, 0, w, h))
      }
    }
  }
  function create(part: Part) {
    const {
      key,
      frame: [left, top, w, h],
      at,
      draw,
      z,
    } = part
    const textureKey = `rift-${key}`
    // Source sheets already supply about two pixels per world unit.
    const scale = part.scale ?? Math.min(5, Math.max(3, Math.ceil(camera.zoom)))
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
      rememberMask(part, tex.canvas)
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
  return (focus: Point, t: number, alarm: boolean) => {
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
      animate(image, obj, focus, t, alarm)
      const mask = masks.get(obj.key)
      const px = Math.floor(x - obj.at[0] - obj.frame[0])
      const py = Math.floor(y - obj.at[1] - obj.frame[1])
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
