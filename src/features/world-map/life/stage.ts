import type Phaser from 'phaser'
import type { Point } from '../../../core/city/rift-city.ts'
import { focusHeight } from '../../../core/city/rift-city.ts'
import type { Pen } from '../../../core/ink.ts'
import { tools } from '../../../core/ink.ts'
import { facade } from '../art/buildings.ts'

type Paint = (p: Pen) => void
export type Stage = ReturnType<typeof stage>
type Effect = 'ring' | 'bird' | 'splash' | 'coin' | 'confetti' | 'fall'
const rows: Record<Effect, number> = { ring: 0, bird: 1, splash: 2, coin: 3, confetti: 4, fall: 5 }

// Small transparent canvases, painted in local world units and sorted alongside the street art.
export function stage(scene: Phaser.Scene, signal: AbortSignal) {
  const parts = { pool: facade(scene, 'pool', 265), yard: facade(scene, 'yard', 319) }
  const sheet = scene.textures.get('street-fx').getSourceImage() as HTMLImageElement
  const layers = new Map<string, { image: Phaser.GameObjects.Image; pen: Pen; frame: number }>()
  const camera = scene.cameras.main
  let centre: Point = [0, 0]
  let frame = 0
  let cast: ReadonlyMap<number, Point> = new Map()
  function clear(key: string) {
    layers.get(key)?.image.destroy()
    scene.textures.remove(key)
    layers.delete(key)
  }
  signal.addEventListener(
    'abort',
    () => {
      for (const key of layers.keys()) {
        clear(key)
      }
    },
    { once: true }
  )
  function visible(x: number, y: number, w: number, h: number) {
    return (
      Math.abs(x - centre[0]) < (camera.displayWidth + w) / 2 + 8 &&
      Math.abs(y - centre[1] + focusHeight) < (camera.displayHeight + h) / 2 + 8
    )
  }
  function stamp(
    id: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    draw: Paint,
    fixed = false
  ) {
    if (!visible(x, y, w, h)) {
      return
    }
    const key = `living-${id}`
    let layer = layers.get(key)
    if (!layer) {
      const tex = scene.textures.createCanvas(key, w * 2, h * 2)
      if (!tex) {
        throw new Error(`Cannot paint ${key}`)
      }
      tex.context.scale(2, 2)
      tex.context.translate(w / 2, h / 2)
      const image = scene.add.image(x, y, key).setScale(0.5)
      layer = { image, pen: tools(tex.context), frame: -1 }
      layers.set(key, layer)
    }
    layer.image.setPosition(x, y)
    if (layer.image.depth !== z) {
      layer.image.setDepth(z)
    }
    if (layer.frame === frame) {
      return
    }
    const painted = layer.frame >= 0
    layer.frame = frame
    if (fixed && painted) {
      return
    }
    const { pen } = layer
    pen.c.clearRect(-w / 2, -h / 2, w, h)
    pen.local(0, 0, () => draw(pen))
  }
  function effect({ c }: Pen, id: Effect, phase: number, x: number, y: number, scale: number) {
    const f = Math.floor(phase * 16) % 16
    c.drawImage(
      sheet,
      (f % 8) * 200,
      (rows[id] * 2 + Math.floor(f / 8)) * 140,
      200,
      140,
      x - 100 * scale,
      y - 70 * scale,
      200 * scale,
      140 * scale
    )
  }
  return {
    art(key: keyof typeof parts, p: Pen) {
      p.local(key === 'pool' ? -132.5 : -159.5, 0, () => parts[key].draw(p))
    },
    stamp,
    effect,
    visible,
    performer(id: number, x: number, y: number, radius: number) {
      const feet = cast.get(id)
      return feet && Math.hypot(feet[0] - x, feet[1] - y) <= radius ? feet : undefined
    },
    begin(focus: Point, ms: number, available: ReadonlyMap<number, Point>) {
      cast = available
      centre = focus
      frame = Math.floor(ms / 50)
    },
    end() {
      for (const [key, layer] of layers) {
        if (layer.frame !== frame) {
          clear(key)
        }
      }
    },
  }
}
