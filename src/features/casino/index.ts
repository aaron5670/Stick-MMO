import type Phaser from 'phaser'
import { atCasino, casinoSpeed, casinoUnits, lobby, vipLift, walkCasino } from '../../core/city/casino.ts'
import type { Point } from '../../core/city/rift-city.ts'
import { focusHeight, streetScale } from '../../core/city/rift-city.ts'
import { approach } from '../../core/city/travel.ts'
import type { Pen } from '../../core/ink.ts'
import { tools } from '../../core/ink.ts'
import type { CityLink, Pistol, StreetFrame } from '../../core/protocol.ts'
import { stick } from '../../core/stick.ts'
import { champagne } from './champagne.ts'
import { crowd } from './crowd.ts'
import { casinoDoors } from './doors.ts'
import { jackpot } from './jackpot.ts'
import { buildFloor } from './layout.ts'
import palace from './palace.png?url'
import type { SlotFactory } from './seats.ts'
import { seats } from './seats.ts'
import { duration, film, score } from './security.ts'
import './casino.css'

function stage(signal: AbortSignal, tap: (x: number, y: number) => boolean) {
  const panel = document.createElement('section')
  panel.className = 'casino'
  panel.hidden = true
  panel.innerHTML = `<canvas tabindex="-1" aria-label="Casino floor"></canvas>
    <strong>Rift City Casino</strong>
    <span></span>
    <button type="button">Skip</button>`
  signal.addEventListener('abort', () => panel.remove(), { once: true })
  const canvas = panel.querySelector('canvas')
  const caption = panel.querySelector('span')
  const action = panel.querySelector('button')
  const context = canvas?.getContext('2d')
  if (!(canvas && context && caption && action)) {
    throw new Error('Casino stage unavailable')
  }
  const move = stick(panel, 'move')
  panel.classList.toggle('touch', matchMedia('(pointer: coarse)').matches)
  let origin: PointerEvent | undefined
  let drag: Point | undefined
  function reset() {
    if (!origin) {
      return
    }
    origin = undefined
    drag = undefined
    move.reset()
  }
  canvas.onpointerdown = (event) => {
    if (panel.classList.contains('screening') || tap(event.clientX, event.clientY)) {
      reset()
      return
    }
    if (origin) {
      return
    }
    canvas.setPointerCapture(event.pointerId)
    origin = event
    if (event.pointerType === 'touch') {
      panel.classList.add('touch')
      move.start(event)
    }
  }
  canvas.onpointermove = (event) => {
    if (origin?.pointerId !== event.pointerId) {
      return
    }
    if (move.owns(event)) {
      drag = move.drag(event)
      return
    }
    const x = event.clientX - origin.clientX
    const y = event.clientY - origin.clientY
    const length = Math.hypot(x, y)
    drag = length > 8 ? [x / length, y / length] : undefined
  }
  canvas.onlostpointercapture = (event) => {
    if (origin?.pointerId === event.pointerId) {
      reset()
    }
  }
  window.addEventListener('blur', reset, { signal })
  window.addEventListener('resize', reset, { signal })
  document.addEventListener('visibilitychange', reset, { signal })
  function steering(input: Point, locked: boolean): Point {
    if (locked) {
      reset()
      return [0, 0]
    }
    return drag ?? input
  }
  return { panel, canvas, caption, action, pen: tools(context), steering, reset }
}

interface CasinoTable {
  close: () => void
  paint: (pen: Pen) => void
  update: (feet: Point, dt: number) => boolean
}

export function startCasino(
  scene: Phaser.Scene,
  signal: AbortSignal,
  pistol: Pistol,
  start: SlotFactory,
  tables: CasinoTable[],
  link?: CityLink
) {
  const { panel, canvas, caption, action, pen, steering, reset } = stage(signal, (x, y) => bank.tap(x, y))
  const bank = seats(scene, signal, canvas, panel, start, link)
  const background = new Image()
  let floor: HTMLCanvasElement | undefined
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const doors = casinoDoors(scene, signal)
  let requested = false
  let crossing = 0
  let solo = false
  let time = 0
  let feet = lobby
  let stride = 0
  let last: Point = [0, 0]
  let refresh = 0
  let silence: (() => void) | undefined
  function close() {
    reset()
    for (const table of tables) {
      table.close()
    }
    bank.close()
    solo = false
    panel.hidden = true
    panel.remove()
    silence?.()
  }
  signal.addEventListener('abort', close, { once: true })
  function approachDoor(dt: number, position: Point, input: Point, view: StreetFrame) {
    const open = doors(dt, position, view, reduced.matches)
    if (input[1] > -0.5 || !atCasino(position) || view.hp === 0 || view.finale) {
      requested = false
      return
    }
    const latest = link?.latest()
    if (requested || !open || (latest && !atCasino(latest.feet))) {
      return
    }
    // Send once per approach, even if the player holds up through the visit.
    requested = true
    if (latest && link) {
      link.visit(true)
    } else {
      solo = true
    }
  }
  function begin() {
    pistol.holster()
    time = reduced.matches ? duration : 0
    stride = 0
    feet = lobby
    last = [0, 0]
    panel.hidden = false
    document.body.append(panel)
    if (!background.src) {
      background.src = palace
    }
    if (!time) {
      silence = score(scene)
    }
  }
  action.onclick = () => {
    if (time < duration) {
      time = duration
      silence?.()
    } else if (solo) {
      close()
    } else {
      link?.visit(false)
    }
  }
  function draw(w: number, h: number, moving: boolean, focus: Point) {
    if (!background.naturalWidth) {
      return
    }
    const { c } = pen
    const elapsed = time - duration
    const zoom = streetScale(w, h)
    const scale = zoom / casinoUnits
    c.save()
    c.translate(w / 2, h / 2)
    if (bank.locked()) {
      const camera = scene.cameras.main
      c.scale(camera.zoom, camera.zoom)
      c.translate(-camera.scrollX - camera.width / 2, -camera.scrollY - camera.height / 2)
    }
    c.translate(0, focusHeight * zoom)
    c.scale(scale, scale)
    c.translate(-focus[0], -focus[1])
    floor ??= buildFloor(background)
    c.drawImage(floor, 0, -vipLift)
    crowd(pen, reduced.matches ? 0 : elapsed)
    if (!reduced.matches) {
      champagne(c, elapsed)
      jackpot(c, elapsed)
    }
    for (const table of tables) {
      table.paint(pen)
    }
    bank.paint(pen, feet, moving ? Math.sin(stride) : 0)
    c.restore()
  }
  function move(axis: Point, dt: number) {
    const from = feet
    const latest = link?.latest()
    if (latest?.casino && link) {
      if (axis[0] !== last[0] || axis[1] !== last[1] || ((axis[0] || axis[1]) && time >= refresh)) {
        link.send({ axis, indoor: true })
        last = axis
        refresh = time + 0.2
      }
      // Spread each 20 Hz step across render frames. Catch up after a delayed packet.
      const gap = Math.hypot(feet[0] - latest.casino[0], feet[1] - latest.casino[1])
      feet = approach(feet, latest.casino, Math.max(casinoSpeed * dt, gap - casinoSpeed * 0.05))
    } else {
      feet = walkCasino(feet, axis, dt)
    }
    stride += (Math.hypot(feet[0] - from[0], feet[1] - from[1]) * 0.2) / casinoUnits
  }
  function update(dt: number, input: Point, walkIn: (progress: number) => void) {
    const view = link?.latest()
    if (view) {
      solo = false
    }
    if (!(solo || view?.casino) || view?.finale) {
      if (crossing || !panel.hidden) {
        crossing = 0
        if (view?.casino) {
          link?.visit(false)
        }
        close()
      }
      return false
    }
    if (panel.hidden) {
      if (!reduced.matches && crossing < 1) {
        crossing = Math.min(1, crossing + dt / 0.2)
        walkIn(crossing)
        return true
      }
      begin()
    }
    link?.sample()
    time += dt
    render(dt, input)
    return true
  }
  function atTable(dt: number) {
    return tables.some((table) => table.update(feet, dt))
  }
  function render(dt: number, input: Point) {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      pen.c.lineCap = 'round'
      pen.c.lineJoin = 'round'
    }
    pen.box(0, 0, w, h, '#070810', '')
    const screening = time < duration
    panel.classList.toggle('screening', screening)
    const label = screening ? 'Skip' : 'Exit casino'
    if (action.textContent !== label) {
      action.textContent = label
      // Space must not activate Exit when the Skip button changes its job.
      if (!screening) {
        canvas.focus({ preventScroll: true })
      }
    }
    const message = screening ? film(pen, time, w, h) : 'Weapons holstered · Drag or use WASD to walk'
    if (caption.textContent !== message) {
      caption.textContent = message
    }
    if (!screening) {
      if (!bank.locked() && atTable(dt)) {
        reset()
        return
      }
      const axis = steering(input, bank.locked())
      move(axis, dt)
      draw(w, h, Math.hypot(...axis) > 0, bank.update(feet, dt))
    }
  }
  return { approachDoor, update }
}
