import { handHeight, range, shotIntervalMs } from '../../core/city/pistol.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { Equipment } from '../../core/city/weapon-pickup.ts'
import type { Pistol } from '../../core/protocol.ts'
import { stick, target } from '../../core/stick.ts'
import './touch.css'

export function touchControls(
  canvas: HTMLCanvasElement,
  hud: HTMLElement,
  signal: AbortSignal,
  pistol: Pistol,
  tap: (e: PointerEvent) => void,
  handY: () => number
) {
  const move = stick(hud, 'move')
  const aim = stick(hud, 'aim')
  const guide = document.createElement('div')
  guide.className = 'aim-guide'
  guide.hidden = true
  guide.innerHTML = `<svg width="36" height="36" viewBox="-18 -18 36 36" fill="none" aria-hidden="true">
  <path d="${target}" stroke="#111623" stroke-width="5"/><path d="${target}" stroke="#ffbc48" stroke-width="2.5"/></svg>`
  hud.append(guide)
  let axis: Point | undefined
  let aimOffset: Point | undefined
  let lastShot = Number.NEGATIVE_INFINITY
  let interval = shotIntervalMs()
  let press: PointerEvent | undefined
  let disabled = false
  function down(e: PointerEvent) {
    if (e.pointerType !== 'touch' || disabled) {
      return
    }
    hud.classList.add('touch')
    // Only browser-generated presses have an active pointer to capture.
    if (e.isTrusted) {
      canvas.setPointerCapture(e.pointerId)
    }
    if (!(move.start(e) || aim.start(e) || press || aim.busy())) {
      press = e
    }
  }
  function point(direction?: Point): Point | undefined {
    guide.hidden = !direction
    if (!direction) {
      return
    }
    const [x, y] = direction
    guide.style.rotate = `${Math.atan2(y, x)}rad`
    guide.style.top = `calc(50% + ${handY()}px)`
    return [x * range, y * range - handHeight]
  }
  function fireIfReady() {
    if (!aimOffset) {
      return
    }
    const now = performance.now()
    if (now - lastShot >= interval && pistol.fire(aimOffset)) {
      // A press just before recovery should retry next frame, without losing a full interval.
      lastShot = now
    }
  }
  function drag(e: PointerEvent) {
    if (e.pointerType !== 'touch') {
      return
    }
    if (move.owns(e)) {
      axis = move.drag(e)
    }
    if (aim.owns(e)) {
      aimOffset = point(aim.drag(e))
      pistol.track(aimOffset)
      fireIfReady()
    }
    if (
      press?.pointerId === e.pointerId &&
      Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) >= 10
    ) {
      press = undefined
    }
  }
  function end(e: PointerEvent) {
    const release = e.type === 'pointerup'
    if (move.owns(e)) {
      move.reset()
      axis = undefined
    } else if (aim.owns(e)) {
      stopAim()
    } else if (press?.pointerId === e.pointerId) {
      drag(e)
      if (release && press) {
        tap(e)
      }
      press = undefined
    }
  }
  function stopAim() {
    if (aimOffset) {
      pistol.track()
    }
    aimOffset = undefined
    guide.hidden = true
    aim.reset()
  }
  function reset() {
    press = undefined
    axis = undefined
    move.reset()
    stopAim()
  }
  if (matchMedia('(pointer: coarse)').matches) {
    hud.classList.add('touch')
  }
  canvas.addEventListener('pointerdown', down, { signal })
  canvas.addEventListener('pointermove', drag, { signal })
  canvas.addEventListener('pointerup', end, { signal })
  canvas.addEventListener('pointercancel', end, { signal })
  canvas.addEventListener('lostpointercapture', end, { signal })
  window.addEventListener('blur', reset, { signal })
  window.addEventListener('resize', reset, { signal })
  document.addEventListener('visibilitychange', reset, { signal })
  return {
    axis: () => axis,
    update(suspended: boolean, equipment: Equipment) {
      interval = shotIntervalMs(equipment)
      if (disabled !== suspended) {
        disabled = suspended
        hud.classList.toggle('suspended', disabled)
        reset()
      }
      fireIfReady()
    },
  }
}
