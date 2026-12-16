import { handHeight, range, shotIntervalMs } from '../../core/city/pistol.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { Equipment } from '../../core/city/weapon-pickup.ts'
import type { Pistol } from '../../core/protocol.ts'
import './touch.css'

const arrow = 'M10 10L-9 -9M-9 5V-9H5'
const target = 'M0 -15V-6M0 6V15M-15 0H-6M6 0H15M10 0A10 10 0 1 1-10 0A10 10 0 1 1 10 0'

function stick(hud: HTMLElement, name: 'move' | 'aim') {
  const base = document.createElement('div')
  base.className = `stick ${name}`
  base.innerHTML = `<svg viewBox="-64 -64 128 128" fill="none" stroke="currentColor" aria-hidden="true">
    <circle r="62" fill="#06101fa3" stroke="#080f1e" stroke-width="4"/>
    <circle r="60" stroke-width="2"/>
    <circle r="41" stroke="white" opacity=".48" stroke-dasharray="2 6" stroke-width="2"/>
    <path d="M-5 -49L0 -54L5 -49M-5 49L0 54L5 49M49 -5L54 0L49 5M-49 -5L-54 0L-49 5" stroke-width="3"/>
    <circle r="9" fill="#101725" stroke-width="2"/>
    <g stroke="#081427" stroke-width="3" stroke-linejoin="round">
      <circle r="25" cy="3" fill="#050c16"/><circle r="25" fill="currentColor"/>
      <path d="M-17 -10Q0 -29 17 -10" stroke="white" opacity=".7"/>
      <path d="${name === 'move' ? arrow : target}"/>
    </g></svg><strong>${name}</strong>`
  hud.append(base)
  const [knob] = base.querySelectorAll('g')
  let finger: number | undefined
  let origin: Point = [0, 0]
  function start(e: PointerEvent) {
    const rect = base.getBoundingClientRect()
    const dx = e.clientX - rect.x - rect.width / 2
    const dy = e.clientY - rect.y - rect.height / 2
    if (Math.hypot(dx, dy) > rect.width / 2 + 14) {
      return false
    }
    if (finger !== undefined) {
      return true
    }
    origin = [e.clientX, e.clientY]
    finger = e.pointerId
    base.style.translate = `${dx}px ${dy}px`
    base.classList.add('active')
    return true
  }
  function drag(e: PointerEvent): Point | undefined {
    const x = e.clientX - origin[0]
    const y = e.clientY - origin[1]
    const length = Math.hypot(x, y)
    const scale = 40 / Math.max(40, length)
    knob.setAttribute('transform', `translate(${x * scale} ${y * scale})`)
    if (length >= 9) {
      base.classList.add('learned')
      return [x / length, y / length]
    }
  }
  function reset() {
    finger = undefined
    base.style.translate = ''
    base.classList.remove('active')
    knob.removeAttribute('transform')
  }
  return {
    start,
    drag,
    reset,
    busy: () => finger !== undefined,
    owns: (e: PointerEvent) => finger === e.pointerId,
  }
}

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
