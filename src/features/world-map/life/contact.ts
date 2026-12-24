import { wheel } from '../../../core/city/districts.ts'
import type { Point } from '../../../core/city/rift-city.ts'

export function proximity() {
  const entered = new Map<string, number>()
  let last = 0
  return (key: string, inside: boolean, t: number) => {
    if (t < last) {
      entered.clear()
    }
    last = t
    if (!inside) {
      entered.delete(key)
      return -1
    }
    const start = entered.get(key) ?? t
    entered.set(key, start)
    return t - start
  }
}

function pocket([x, y]: Point) {
  const dx = x - wheel[0],
    dy = 2 * (y - wheel[1])
  if (Math.abs(Math.hypot(dx, dy) - 190) > 35) {
    return
  }
  return Math.atan2(dx, dy)
}
export function ballMotion() {
  let angle = 0
  let previous = -1
  let contact: number | undefined
  let target = 0
  return (t: number, feet: Point) => {
    const aim = pocket(feet)
    if (previous < 0 || t < previous || t - previous > 1) {
      angle = t * 1.45
      contact = undefined
    }
    const dt = Math.max(0, Math.min(0.1, t - previous))
    previous = t
    if (aim === undefined) {
      contact = undefined
    } else if (contact === undefined) {
      contact = t
      target = aim
    }
    const age = contact === undefined ? Number.POSITIVE_INFINITY : t - contact
    const jump = Math.min(1, Math.max(0, (age - 0.8) * 4))
    const diff = target + (jump * 2 * Math.PI) / 37 - angle
    angle += age < 1.6 ? Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 9)) : dt * 1.45
    return { angle, height: 14 * Math.sin(Math.PI * jump), magnet: age > 0.63 && age < 1.38 }
  }
}
