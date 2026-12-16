import type Phaser from 'phaser'
import type { Point } from '../../core/city/rift-city.ts'
import { spawn, streetScale } from '../../core/city/rift-city.ts'

const focusHeight = 19

export function lockCamera(
  scene: Phaser.Scene,
  signal: AbortSignal,
  tap: (offset: Point, primary: boolean) => void,
  track: (offset?: Point) => void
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
      track(offset(mouse))
    }
  }
  camera.setBackgroundColor('#76dbfa')
  resize()
  scene.scale.on('resize', resize)
  signal.addEventListener('abort', () => scene.scale.off('resize', resize), { once: true })
  const { canvas } = scene.game
  function clearMouse() {
    mouse = undefined
    track()
  }
  function hover(e: PointerEvent) {
    if (e.pointerType === 'mouse') {
      mouse = [e.clientX, e.clientY]
      track(offset(mouse))
    }
  }
  function select(e: PointerEvent) {
    tap(offset([e.clientX, e.clientY]), e.button === 0)
  }
  canvas.addEventListener('pointerenter', hover, { signal })
  canvas.addEventListener('pointermove', hover, { signal })
  canvas.addEventListener('pointerleave', clearMouse, { signal })
  window.addEventListener('blur', clearMouse, { signal })
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), { signal })
  let press: Point | undefined
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch') {
        clearMouse()
        press = e.isPrimary ? [e.clientX, e.clientY] : undefined
      } else if (e.button === 0 || e.button === 2) {
        hover(e)
        select(e)
      }
    },
    { signal }
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (
        press &&
        e.pointerType === 'touch' &&
        e.isPrimary &&
        Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 10
      ) {
        select(e)
      }
      press = undefined
    },
    { signal }
  )
  canvas.addEventListener(
    'pointercancel',
    () => {
      clearMouse()
      press = undefined
    },
    { signal }
  )
  return follow
}
