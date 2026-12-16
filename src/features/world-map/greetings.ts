import type { Activity } from '../../core/city/activities.ts'
import type { Witness } from '../../core/city/witnesses.ts'
import type { Gesture } from './animation/gestures.ts'

export const gestures = {
  acknowledge: 'wave',
  browse: 'point',
  inspect: 'inspect',
  rest: 'rest',
  wait: 'tap',
  watch: 'watch',
} as const satisfies Partial<Record<Activity['kind'], Gesture>>

const reactions = {
  flee: 'fear',
  watch: 'look',
  freeze: 'surprise',
  resume: 'relief',
  investigate: 'inspect',
} as const

export function response(w: Witness) {
  return w.emotion === 'nervous' ? 'shake' : reactions[w.action]
}
