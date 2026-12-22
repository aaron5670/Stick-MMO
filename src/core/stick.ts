import type { Point } from './city/rift-city.ts'
import './stick.css'

const arrow = 'M10 10L-9 -9M-9 5V-9H5'
export const target = 'M0 -15V-6M0 6V15M-15 0H-6M6 0H15M10 0A10 10 0 1 1-10 0A10 10 0 1 1 10 0'

export function stick(hud: HTMLElement, name: 'move' | 'aim') {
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
