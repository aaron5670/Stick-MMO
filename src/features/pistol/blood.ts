import type { Shot } from '../../core/city/pistol.ts'
import type { Point } from '../../core/city/rift-city.ts'

const lifetime = 10 * 60 * 1000
const frames = 18

interface Splash {
  at: number
  base: number
  feet: Point
  sign: number
}

// The room buffer and standalone simulation retain each shot across many frames.
// Keep the splash independent of the short shot tail and of the victim's movement.
export function bloodEffects() {
  const seen = new WeakSet<Shot>()
  const splashes = new Set<Splash>()

  function hit(shot: Shot, at: number) {
    if (shot.hit === undefined || (shot.hit < 0 && shot.remainingHp === undefined) || seen.has(shot)) {
      return
    }
    seen.add(shot)
    const dx = Math.cos(shot.angle)
    const dy = Math.sin(shot.angle)
    const vertical = dy < 0 ? 1 : 2
    const direction = Math.abs(dx) >= Math.abs(dy) ? 0 : vertical
    // Older rooms only supplied the contact point, six pixels short of centre.
    splashes.add({
      at,
      base: (direction * 2 + shot.variant) * frames * 2,
      feet: shot.targetFeet ?? [shot.to[0] + dx * 6, shot.to[1] + dy * 6],
      sign: dx < 0 ? -1 : 1,
    })
  }

  function paint(now: number, draw: (feet: Point, sign: number, ground: number, air?: number) => void) {
    for (const splash of splashes) {
      const age = now - splash.at
      if (age >= lifetime) {
        splashes.delete(splash)
        continue
      }
      const frame = Math.floor(age * 0.03)
      const { base, feet, sign } = splash
      draw(feet, sign, base + frames + Math.min(frames - 1, frame), frame < frames ? base + frame : undefined)
    }
  }

  return { hit, paint }
}
