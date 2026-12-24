import type { Activity } from '../../../core/city/activities.ts'
import type { Reaction } from '../../../core/city/pedestrians.ts'
import { sprintMs } from '../../../core/city/pedestrians.ts'
import type { Stop } from '../../../core/city/routines.ts'
import type { Witness } from '../../../core/city/witnesses.ts'
import { gestures, response } from '../greetings.ts'
import { regular } from '../life/regulars.ts'
import type { Gesture } from './gestures.ts'
import { ease, keys } from './gestures.ts'

export interface Cue {
  at: number
  duration: number
  facing?: 1 | -1
  gesture: Gesture
  layer: 'emotion' | 'social' | 'activity'
}

const idle = [
  'stretch',
  'watch',
  'adjust',
  'inspect',
  'hips',
  'tap',
  'scratch',
  'look',
  'fold',
  'rest',
] as const
const replies = ['talk', 'laugh', 'shrug', 'excited'] as const
const walks = [
  // Half stride, arm excursion, lean, rise, elbow bend.
  [7, 30, 1, 1.3, 12],
  [8, 47, 2, 2, 22],
  [6.5, 50, 3, 1.6, 45],
  [5, 23, 2, 1, 56],
  [7.5, 20, 0, 1.4, 6],
] as const
export interface Actor {
  beat: number
  cycle: number
  dip: number
  dx: number
  dy: number
  facing: number
  flutter: number
  gesture?: Gesture
  index: number
  interrupted: number
  lean: number
  returned: number
  run: boolean
  speaking: boolean
  step: number
  style: (typeof walks)[number]
  t: number
  tilt: number
  walk: number
  weight: number
  wristX: number
  wristY: number
  x: number
  y: number
}
export function actor(index: number): Actor {
  return {
    index,
    interrupted: -1,
    style: walks[index % walks.length],
    speaking: false,
    t: 0,
    weight: 0,
    wristX: 0,
    wristY: 0,
    lean: 0,
    dip: 0,
    tilt: 0,
    flutter: 0,
    beat: 0,
    step: 7,
    cycle: (index * 0.381_966) % 1,
    walk: 0,
    dx: 1,
    dy: 0,
    x: 0,
    y: 0,
    run: false,
    facing: 0,
    returned: -1,
  }
}

function play(a: Actor, gesture: Gesture, t: number) {
  if (t < 0 || t >= 1) {
    return
  }
  a.gesture = gesture
  a.t = t
  const [lean, dip, tilt] = keys[gesture]
  const recoil = gesture === 'surprise'
  const load = recoil ? 0 : Math.sin(Math.PI * Math.min(1, t / 0.21))
  const w = ease(recoil ? t * 8 : (t - 0.09) * 4.7) * ease((1 - t) * 4)
  const beat = Math.sin((t - 0.28) * Math.PI * 5) * w
  a.weight = w
  a.beat = beat
  a.lean += lean * (w - load * 0.23)
  a.dip += dip * w + load * 1.1
  a.tilt += tilt * w
  if (gesture === 'nod' || gesture === 'laugh' || gesture === 'exhausted') {
    a.dip += beat * 1.5
    a.tilt += beat * 8
  }
  if (gesture === 'fear') {
    const glance = ease((t - 0.18) * 5) * ease((0.89 - t) * 5)
    a.lean -= 3.5 * glance
    a.tilt -= 11 * glance
  }
  if (gesture === 'shake' || gesture === 'look' || gesture === 'frustrated') {
    a.lean += beat * 2
    a.tilt += beat * 11
  }
}

function social(a: Actor, { turn, reply, facing }: Activity, stop?: Stop) {
  a.speaking = true
  a.facing = facing
  if (turn < 0) {
    return play(a, 'listen', turn + 1)
  }
  if (turn >= 1) {
    return play(a, 'nod', turn - 1)
  }
  const variant = (a.index + Math.floor((stop?.at ?? 0) / 5000)) % 4
  const opening = variant === 1 ? 'talk' : 'wave'
  play(a, reply ? replies[variant] : opening, turn)
}

function ambient(a: Actor, ms: number, stop: Stop) {
  const span = stop.until - stop.at
  const elapsed = ms - stop.at
  const seed = (a.index + 1) * 7919 + Math.floor(stop.at)
  const period = 4200 + (seed % 2100)
  const clock = elapsed + (stop.at === 0 ? seed % period : 0)
  const round = Math.floor(clock / period)
  const n = ((seed + round * 4937) % 65_521) ** 2 % 65_521
  const time = clock % period
  if (span < 1250 || n % 7 === 0 || time > 2200) {
    return
  }
  play(a, idle[n % idle.length], (time - 150) / Math.min(span - 250, 1350 + (n % 660)))
}

function respond(a: Actor, ms: number, r: Reaction) {
  const age = ms - r.at
  if (r.returning) {
    return play(a, 'exhausted', (ms - a.returned) / 1750)
  }
  if (r.searchAt !== undefined) {
    const elapsed = ms - r.searchAt
    if (elapsed < 1200) {
      return play(a, 'confused', elapsed / 1200)
    }
    return play(a, 'inspect', ((elapsed - 1200) % 1800) / 1800)
  }
  if (!r.escape) {
    return play(a, 'surprise', age / 350)
  }
  if (age < 150) {
    return play(a, 'surprise', age / 150)
  }
  if (age < sprintMs) {
    return play(a, 'fear', (age - 150) / (sprintMs - 150))
  }
  if (age < 1500) {
    return play(a, 'exhausted', (age - sprintMs) / (1500 - sprintMs))
  }
  play(a, 'relief', (age - 1500) / 1120)
}

// Even culled walkers must discard interrupted cues and remember when
// the return began. Phase 6 carries a return flag without a timestamp.
export function trackReaction(a: Actor, ms: number, r?: Reaction) {
  if (!r?.returning) {
    a.returned = -1
  } else if (a.returned < 0 || ms < a.returned) {
    a.returned = ms
  }
  if (ms < a.interrupted) {
    a.interrupted = -1
  }
  if (r) {
    a.interrupted = ms
  }
}

// Exactly one upper-body action. Sample from street time, with no pending
// callbacks or queued gestures surviving a change of state.
export function act(
  a: Actor,
  ms: number,
  r?: Reaction,
  activity?: Activity,
  stop?: Stop,
  cue?: Cue,
  witness?: Witness
) {
  const breath = ms / (470 + (a.index % 7) * 39) + a.index * 2.4
  const sway = Math.sin(breath * 0.57)
  a.gesture = undefined
  a.t = 0
  a.weight = 0
  a.beat = 0
  a.speaking = false
  a.facing = 0
  a.lean = (1 - a.walk) * sway * 0.9
  a.dip = Math.sin(breath) * 0.58
  a.tilt = sway * 3
  trackReaction(a, ms, r)
  if (r) {
    return respond(a, ms, r)
  }
  if (witness) {
    a.interrupted = ms
    a.facing = witness.facing ?? 0
    const age = ms - witness.at
    const duration = witness.action === 'freeze' ? 350 : 1280
    return play(a, response(witness), (age % duration) / duration)
  }
  const active = cue && cue.at > a.interrupted && ms >= cue.at && ms < cue.at + cue.duration
  if (activity?.kind === 'talk' && !(active && cue.layer === 'emotion')) {
    a.interrupted = ms
    return social(a, activity, stop)
  }
  if (active) {
    a.facing = a.walk ? 0 : (cue.facing ?? 0)
    return play(a, cue.gesture, (ms - cue.at) / cue.duration)
  }
  pastime(a, ms, activity, stop)
}

function pastime(a: Actor, ms: number, activity?: Activity, stop?: Stop) {
  const job = regular(-a.index - 1, stop)
  if (job && job.at > a.interrupted && activity?.kind !== 'acknowledge') {
    a.facing = activity?.facing ?? 0
    play(a, job.gesture, (ms - job.at) / job.duration)
    return
  }
  if (activity && activity.kind !== 'walkTogether' && activity.kind !== 'talk') {
    a.facing = activity.kind === 'wait' && activity.turn > 0.72 ? -activity.facing : activity.facing
    const { turn } = activity
    if (activity.kind === 'acknowledge' && (turn < 0 || turn >= 1)) {
      return play(a, 'nod', turn < 0 ? turn + 1 : turn - 1)
    }
    return play(a, gestures[activity.kind], turn)
  }
  if (stop) {
    ambient(a, ms, stop)
  }
}
