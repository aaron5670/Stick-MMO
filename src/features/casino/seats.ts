import type Phaser from 'phaser'
import { nearbySeat, slotSeats } from '../../core/city/casino.ts'
import { podiums } from '../../core/city/fortune.ts'
import type { Point } from '../../core/city/rift-city.ts'
import { rail } from '../../core/city/roulette.ts'
import type { Pen } from '../../core/ink.ts'
import type { CityLink } from '../../core/protocol.ts'
import { guestPlayer, sit } from './player.ts'
import { glow } from './room.ts'

export type SlotFactory = (
  scene: Phaser.Scene,
  signal: AbortSignal,
  canvas: HTMLCanvasElement,
  leave: () => void
) => {
  begin: () => void
  command: (action: 'bet' | 'spin' | 'cash' | 'skip') => void
  reset: () => void
  tap: (x: number, y: number) => void
  update: (dt: number) => number
  reaction: () => number
}

function extraStool({ line, oval, gradient }: Pen) {
  line('M1411 810V828', '#31101b', 9)
  oval(1411, 826, 16, 6, '#ffb42c', '#270910', 2)
  line('M1411 810V825', '#ffbf32', 4)
  oval(1411, 795, 21, 13, '#56051a', '#200e12', 3)
  oval(1411, 790, 20, 10, gradient(780, 800, '#f32936', '#8a081a'), '#ffb440', 2)
}

export function seats(
  scene: Phaser.Scene,
  signal: AbortSignal,
  canvas: HTMLCanvasElement,
  panel: HTMLElement,
  start: SlotFactory,
  link?: CityLink
) {
  let active: number | undefined
  let near: number | undefined
  let busy = false
  let releasing = false
  let progress = 0
  let prompt: Point = [0, 0]
  function clear() {
    active = undefined
    near = undefined
    progress = 0
    panel.classList.remove('seated')
  }
  const slots = start(scene, signal, canvas, () => {
    if (link?.latest()) {
      releasing = true
      link.seat(null)
    }
    clear()
  })
  function select(index: number) {
    near = undefined
    active = index
    panel.classList.add('seated')
    canvas.focus({ preventScroll: true })
    slots.begin()
  }
  function request() {
    if (near === undefined || busy || active !== undefined || !scene.sys.isActive()) {
      return
    }
    if (link?.latest()) {
      link.seat(near)
    } else {
      select(near)
    }
  }
  const keys = new Map<string, Parameters<typeof slots.command>[0]>([
    ['KeyB', 'bet'],
    ['Space', 'spin'],
    ['Escape', 'cash'],
    ['Enter', 'skip'],
  ])
  window.addEventListener(
    'keydown',
    (e) => {
      if (panel.hidden || e.altKey || e.ctrlKey || e.metaKey) {
        return
      }
      if (active === undefined) {
        if (e.code === 'KeyE' && !e.repeat) {
          request()
        }
        return
      }
      const action = keys.get(e.code)
      if (!action) {
        return
      }
      e.preventDefault()
      e.stopImmediatePropagation()
      if (!e.repeat) {
        slots.command(action)
      }
    },
    { signal, capture: true }
  )
  function tap(x: number, y: number) {
    if (active !== undefined) {
      slots.tap(x, y)
      return true
    }
    if (near !== undefined && Math.abs(x - prompt[0]) < 76 && Math.abs(y - prompt[1]) < 23) {
      request()
      return true
    }
    return false
  }
  function update(feet: Point, dt: number) {
    const state = link?.latest()
    if (state?.seat === undefined) {
      releasing = false
    } else if (active === undefined && !releasing) {
      select(state.seat)
    }
    if (active === undefined) {
      near = nearbySeat(feet)
      busy = near !== undefined && !!state?.guests?.some(([, , occupied]) => occupied === near)
      return feet
    }
    const seat = slotSeats[active]
    progress = slots.update(dt)
    return [feet[0] + (seat[0] - feet[0]) * progress, feet[1] + (seat[1] - feet[1]) * progress] as Point
  }
  function paint(p: Pen, feet: Point, stride: number) {
    extraStool(p)
    if (near !== undefined) {
      const [x, y] = slotSeats[near]
      glow(p, x, y - 14, 32, '#ffe460')
      p.oval(x, y - 14, 21, 10, '', '#fff598', 2)
    }
    paintGuests(p)
    paintLocal(p, feet, stride)
  }
  function tablePosition(id: number) {
    const state = link?.latest()
    const contestant = state?.fortune?.seats.findIndex((s) => s.id === id) ?? -1
    const bettor = state?.roulette?.guests.find((g) => g.id === id)
    return bettor ? rail[bettor.chair] : podiums[contestant]
  }
  function paintGuests(p: Pen) {
    const state = link?.latest()
    for (const [id, point, seat, chair] of state?.guests ?? []) {
      const spot = tablePosition(id)
      if (spot) {
        guestPlayer(p, spot, false, 0)
        continue
      }
      if (chair) {
        sit(p, point, chair, 1, false)
        continue
      }
      if (seat === undefined || seat === null) {
        p.c.save()
        if (active !== undefined) {
          // Fade spectators crossing the player's silhouette during the close-up.
          const [x, y] = slotSeats[active]
          const gap = Math.hypot((point[0] - x) * 1.5, point[1] - y)
          p.c.globalAlpha *= 1 - progress * Math.min(1, Math.max(0, (100 - gap) / 25))
        }
        guestPlayer(p, point, false, 0)
        p.c.restore()
      } else {
        sit(p, point, slotSeats[seat], 1, false)
      }
    }
  }
  function paintLocal(p: Pen, feet: Point, stride: number) {
    if (active === undefined) {
      guestPlayer(p, feet, true, stride)
    } else {
      sit(p, feet, slotSeats[active], progress, true, slots.reaction())
    }
    if (near === undefined) {
      return
    }
    const [x, y] = slotSeats[near]
    const anchor = p.c.getTransform().transformPoint({ x, y: y - 133 })
    const px = Math.round(Math.max(82, Math.min(canvas.width - 82, anchor.x)))
    const py = Math.round(Math.max(88, anchor.y))
    prompt = [px, py]
    p.c.save()
    p.c.resetTransform()
    p.local(px, py, () => {
      p.path('M-10 20L0 31L10 20Z', '#ffcb47', '')
      p.box(-76, -23, 152, 46, '#200c20', '#ffcf59', 2, 9)
      const promptText = matchMedia('(pointer:coarse)').matches ? 'PLAY SLOTS' : '[E]  PLAY SLOTS'
      p.text(busy ? 'OCCUPIED' : promptText, 0, 6, 16, '#fff2bb')
    })
    p.c.restore()
  }
  function close() {
    if (active !== undefined && !signal.aborted) {
      slots.reset()
    }
    releasing = false
    clear()
  }
  return { tap, paint, update, close, locked: () => active !== undefined }
}
