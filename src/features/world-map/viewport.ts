import type Phaser from 'phaser'
import { handHeight } from '../../core/city/pistol.ts'
import type { Point } from '../../core/city/rift-city.ts'
import { spawn, streetScale } from '../../core/city/rift-city.ts'
import type { Pistol } from '../../core/protocol.ts'
import { touchControls } from './touch.ts'

const focusHeight = 19

export function lockCamera(
  scene: Phaser.Scene,
  signal: AbortSignal,
  board: (offset: Point) => boolean,
  pistol: Pistol,
  hud: HTMLElement
) {
  const camera = scene.cameras.main
  let focus = spawn
  let mouse: Point | undefined
  // The camera is locked to the walker. Keep the cursor relative to the feet
  // so walking and transient camera shake cannot move the aim point.
  function offset([x, y]: Point): Point {
    return [(x - camera.width / 2) / camera.zoom, (y - camera.height / 2) / camera.zoom - focusHeight]
  }
  function follow(p: Point) {
    focus = p
    camera.centerOn(p[0], p[1] - focusHeight)
  }
  function resize() {
    const { width, height } = scene.scale
    camera.setSize(width, height).setZoom(streetScale(width, height))
    follow(focus)
    if (mouse) {
      pistol.track(offset(mouse))
    }
  }
  camera.setBackgroundColor('#76dbfa')
  resize()
  scene.scale.on('resize', resize)
  signal.addEventListener('abort', () => scene.scale.off('resize', resize), { once: true })
  const { canvas } = scene.game
  function clearMouse() {
    mouse = undefined
    pistol.holdMouse(false)
    pistol.track()
  }
  function hover(e: PointerEvent) {
    if (e.pointerType === 'mouse') {
      mouse = [e.clientX, e.clientY]
      pistol.track(offset(mouse))
    }
  }
  function select(e: PointerEvent) {
    const point = offset([e.clientX, e.clientY])
    if (e.button === 0 && board(point)) {
      return
    }
    if (e.pointerType === 'mouse' && e.buttons) {
      pistol.holdMouse(true)
    } else {
      pistol.fire(point)
    }
  }
  function release(e: PointerEvent) {
    if (e.pointerType === 'mouse') {
      pistol.holdMouse(false)
    }
  }
  window.addEventListener('pointerup', release, { signal })
  window.addEventListener('pointercancel', release, { signal })
  canvas.addEventListener('pointerenter', hover, { signal })
  canvas.addEventListener('pointermove', hover, { signal })
  canvas.addEventListener(
    'pointerleave',
    (e) => {
      if (e.pointerType === 'mouse') {
        clearMouse()
      }
    },
    { signal }
  )
  window.addEventListener('blur', clearMouse, { signal })
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), { signal })
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'touch' && (e.button === 0 || e.button === 2)) {
        hover(e)
        select(e)
      }
    },
    { signal }
  )
  const touch = touchControls(
    canvas,
    hud,
    signal,
    pistol,
    select,
    () => (focusHeight - handHeight) * camera.zoom
  )
  return { follow, touch }
}
