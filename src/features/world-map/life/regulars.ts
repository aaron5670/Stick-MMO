import type { Stop } from '../../../core/city/routines.ts'
import type { Cue } from '../animation/acting.ts'
import type { Gesture } from '../animation/gestures.ts'

// Opposite ends of the same shift. A VIP arrives with money and leaves without it.
const shifts = new Map<number, readonly [Gesture, Gesture]>([
  [-15, ['watch', 'wave']],
  [-16, ['inspect', 'tap']],
  [-17, ['inspect', 'watch']],
  [-18, ['exhausted', 'relief']],
  [-21, ['inspect', 'adjust']],
  [-34, ['wave', 'goodbye']],
  [-35, ['inspect', 'watch']],
  [-36, ['excited', 'frustrated']],
  [-37, ['frustrated', 'excited']],
  [-38, ['fold', 'look']],
  [-39, ['fold', 'hips']],
  [-40, ['blind', 'adjust']],
  [-41, ['surprise', 'shake']],
  [-42, ['point', 'shrug']],
  [-43, ['stretch', 'exhausted']],
  [-44, ['wave', 'talk']],
  [-45, ['point', 'laugh']],
  [-46, ['watch', 'hips']],
  [-47, ['exhausted', 'watch']],
  [-48, ['stretch', 'exhausted']],
  [-49, ['adjust', 'relief']],
  [-50, ['tap', 'adjust']],
])
export function regular(id: number, stop?: Stop): Cue | undefined {
  if (!stop?.visit || stop.event) {
    return
  }
  const pair = shifts.get(id)
  if (!pair) {
    return
  }
  return { gesture: pair[stop.visit % 2], at: stop.at, duration: stop.until - stop.at, layer: 'activity' }
}
