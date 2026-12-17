import type Phaser from 'phaser'
import { tools } from '../../core/ink.ts'
import { buttons, cabinet, centers, display, height, lineY, symbol, width } from './art.ts'
import type { Film } from './film.ts'
import { film } from './film.ts'
import type { Wallet } from './round.ts'
import { strips } from './round.ts'

export function layout(w: number, h: number) {
  const fit = Math.min((w - 8) / width, (h - 8) / height)
  let scale = fit < 1 ? fit : Math.floor(fit)
  if (scale > 1 && w - width * scale < 200 && h - height * scale < 190) {
    scale -= 1
  }
  const wide = w - width * scale >= 200
  const tall = !wide && h - height * scale >= 190
  const x = (wide ? Math.round((w - width * scale) * 0.41) : 0) - (w % 2) / 2
  const y = (tall ? Math.round((h - height * scale) * 0.34) : 0) - (h % 2) / 2
  return { scale, x, y, panX: wide ? Math.round(w * 0.125) : 0, panY: tall ? Math.round(h * 0.125) : 0 }
}

export function hit(w: number, h: number, px: number, py: number, filmActive: boolean) {
  const { scale, x, y } = layout(w, h)
  const u = (px - w / 2 - x) / scale + width / 2
  const v = (py - h / 2 - y) / scale + height / 2
  if (filmActive) {
    return u >= 101 && u <= 207 && v >= 249 && v <= 293 ? 'skip' : undefined
  }
  if (v >= 236 && v <= 282) {
    return buttons.find((b) => u >= b.x && u <= b.x + b.w)?.action
  }
}

export function machine(scene: Phaser.Scene, canvas: HTMLCanvasElement) {
  const floor = scene.textures.addCanvas('slot-floor', canvas)
  const face = scene.textures.createCanvas('slot-panel', width * 2, height * 2)
  // Leave a transparent gutter around the angled plunger, including its stroke.
  const cell = 128
  const icons = scene.textures.createCanvas('slot-symbols', 5 * cell, cell)
  if (!(floor && face && icons)) {
    throw new Error('Missing slot canvas')
  }
  const art = tools(icons.context)
  art.c.scale(2, 2)
  for (let i = 0; i < 5; i += 1) {
    art.local(((i + 0.5) * cell) / 2, cell / 4, () => symbol(art, i))
    icons.add(i, 0, i * cell, 0, cell, cell)
  }
  const p = tools(face.context)
  p.c.scale(2, 2)
  const background = scene.add.image(0, 0, floor).setDepth(100_000).setVisible(false)
  const root = scene.add.container(0, 0).setDepth(100_001).setVisible(false)
  const image = scene.add.image(0, 0, face).setOrigin(0).setScale(0.5)
  const reels = scene.add.container()
  const clip = scene.make.graphics({ x: 0, y: 0 }, false)
  clip.fillRect(35, 100, 238, 78)
  const mask = clip.createGeometryMask()
  reels.setMask(mask)
  root.add([image, reels])
  const windows = centers.map((x) =>
    [-1, 0, 1].map(() => {
      const tile = scene.add.image(x, lineY, icons, 0).setScale(0.5)
      reels.add(tile)
      return tile
    })
  )
  const effects = centers.map((x) => {
    const spark = scene.add.sprite(x, 176, 'slot-brake')
    root.add(spark)
    return spark
  })
  const bursts = [-1, 1].map((side) => {
    const burst = scene.add.sprite(154 + side * 74, 105, 'slot-flush')
    root.add(burst)
    return burst
  })
  function show(on: boolean) {
    background.setVisible(on)
    root.setVisible(on)
  }
  function resize(w: number, h: number) {
    if (!floor) {
      return
    }
    floor.setSize(w, h)
    // Resizing a canvas resets line styles used by the casino figure painter.
    floor.context.lineCap = 'round'
    floor.context.lineJoin = 'round'
    background.setSizeToFrame().setOrigin(0.5)
  }
  function draw(view: View) {
    // The floor painter projects the live camera into a screen-sized texture.
    // Present it 1:1, including during the pan, so the hero is never upsampled.
    const { zoom, scrollX, scrollY, width: vw, height: vh } = scene.cameras.main
    background.setPosition(scrollX + vw / 2, scrollY + vh / 2).setScale(1 / zoom)
    const { w, h, elapsed, round, cut, wallet, reduce } = view
    const { scale, x, y, panX, panY } = layout(w, h)
    const factor = scale / 2
    const left = panX + (x - (width * scale) / 2) / 2
    const top = panY + (y - (height * scale) / 2) / 2
    root.setPosition(left, top).setScale(factor).setAlpha(view.alpha)
    clip.setPosition(left, top).setScale(factor)
    p.c.clearRect(0, 0, width, height)
    reels.setVisible(!cut)
    if (cut === undefined) {
      cabinet(p, reduce ? 0 : Math.floor(view.clock * 7))
      display(p, wallet.balance, wallet.bet, view.win, view.message, !!round)
    } else {
      film(p, cut, reduce ? 0.5 : elapsed, cut === 'cash' ? wallet.balance : view.win)
    }
    roll(view)
    shower(view)
  }
  function roll({ round, wallet, elapsed, reduce }: View) {
    for (const [i, strip] of strips.entries()) {
      const start = wallet.stops[i]
      const target = round?.stops[i] ?? start
      const u = Math.min(1, elapsed / stopTimes[i])
      const travel = 16 + ((target - start + 16) % 16)
      const progress = reduce ? Number(u === 1) : 1 - (1 - u) ** 1.65
      const position = start + (round ? travel * progress : 0)
      const stop = Math.floor(position)
      for (const [row, tile] of windows[i].entries()) {
        const offset = row - 1
        tile.setFrame(strip[(stop + offset + 16) % 16])
        tile.y = lineY + Math.round((offset + stop - position) * 70)
      }
      const spark = effects[i]
      const age = elapsed - stopTimes[i]
      const frame = Math.floor(30 * (age < 0 ? (elapsed + i * 0.17) % 0.48 : age))
      spark.setVisible(!reduce && !!round && frame < 15).setFrame(Math.min(15, frame))
    }
  }
  function shower({ cut, win, elapsed, reduce }: View) {
    for (const [i, burst] of bursts.entries()) {
      const delay = elapsed - i * 0.13
      const frame = Math.floor((cut === 'jackpot' ? delay % 1 : delay) * 30)
      const active = cut === 'win' || cut === 'jackpot' || (win > 0 && !cut)
      burst.setVisible(!reduce && active && frame >= 0 && frame < 30)
      if (burst.visible) {
        burst.setFrame(frame)
      }
    }
  }
  function dispose() {
    mask.destroy()
    clip.destroy()
    for (const key of ['slot-floor', 'slot-panel', 'slot-symbols']) {
      scene.textures.remove(key)
    }
  }
  return { show, resize, draw, dispose }
}

export const stopTimes = [0.93, 1.31, 1.77]

interface View {
  alpha: number
  clock: number
  cut?: Film
  elapsed: number
  h: number
  message: string
  reduce: boolean
  round?: Wallet
  w: number
  wallet: Wallet
  win: number
}
