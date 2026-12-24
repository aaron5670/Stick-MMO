import { bridges, roads } from '../../core/city/districts.ts'
import { gangOf } from '../../core/city/gangs.ts'
import { distance } from '../../core/city/navigation.ts'
import { walkers } from '../../core/city/pedestrians.ts'
import type { Point } from '../../core/city/rift-city.ts'
import type { Travel } from '../../core/city/travel.ts'
import type { StreetFrame } from '../../core/protocol.ts'
import { tickMs } from '../../core/protocol.ts'

interface Track {
  at: number
  foot: number
  point: Point
  progress: number
}

interface Step {
  cutoff: number
  gain: number
  pan: number
  slot: number
}

const levels = [1, 0.68, 0.38, 0.17, 0.08, 0]
const range = 150
const playerStride = 10 * Math.PI

// Match the paved roads and the plank deck, including the landings on either bank.
function surface([x, y]: Point) {
  for (const [kind, a, b, u, v, r] of bridges) {
    const dx = a === u ? r : 0
    const dy = b === v ? r : 0
    if (x >= a - dx && x <= u + dx && y >= b - dy && y <= v + dy) {
      if (kind === 'wood') {
        return 2
      }
      return kind === 'stone' ? 0 : 1
    }
  }
  return Number(roads.some(([a, b, u, v]) => x >= a - 34 && x <= u + 34 && y >= b - 34 && y <= v + 34))
}
function mix(id: number, track: Track, listener: Point, gap: number): Step {
  const section = Math.floor(gap / 30)
  const gain = levels[section] + (levels[section + 1] - levels[section]) * (gap / 30 - section)
  const bank = surface(track.point) + (gangOf(id) ? 3 : 0)
  return {
    slot: bank * 8 + track.foot + 2 * Math.floor(Math.random() * 4),
    gain: gain * (id < 0 ? 0.65 : 1),
    pan: (0.65 * (track.point[0] - listener[0])) / Math.hypot(gap, 24),
    cutoff: 14_500 * 0.075 ** (gap / range),
  }
}

type Listener = Pick<Travel, 'feet' | 'riding' | 'cabin'>

function sampleStreet(
  travel: Listener,
  view: StreetFrame,
  crowd: Point[],
  sample: (id: number, point: Point) => void
) {
  if (!travel.riding && view.hp !== 0) {
    sample(0, travel.feet)
  }
  for (const [id, x, y, riding] of view.nearby.values()) {
    if (!riding) {
      sample(id, [x, y])
    }
  }
  for (const [id, point] of walkers(crowd, view.down)) {
    sample(id, point)
  }
}

// Track displacement on the interpolated street clock. A held network frame
// advances no feet. A first sighting, teleport or resumed tab starts silently.
export function cadence(play: (step: Step) => void) {
  const tracks = new Map<number, Track>()
  let previous = 0
  let viewer = -1
  function move(id: number, point: Point, now: number) {
    const track = tracks.get(id)
    if (!track) {
      tracks.set(id, { point, at: now, progress: 0.5, foot: 0 })
      return
    }
    const elapsed = now - track.at
    const moved = distance(point, track.point)
    track.at = now
    track.point = point
    if (moved > elapsed * 0.25 + 2) {
      track.progress = 0.5
      return
    }
    if (!moved) {
      return
    }
    // NPCs lengthen their strides when fleeing or chasing. Players land
    // one audible beat per full animation cycle, about 4.2 per second.
    const stride = id < 0 ? 11 + (140 * moved) / elapsed : playerStride
    track.progress += moved / stride
    const landed = track.progress >= 1
    if (landed) {
      track.progress %= 1
      track.foot = 1 - track.foot
    }
    return { track, landed }
  }

  return (travel: Listener, view: StreetFrame, crowd: Point[]) => {
    const now = view.tick * tickMs
    if (view.id !== viewer || now < previous || now - previous > 200) {
      tracks.clear()
      viewer = view.id
    } else if (now === previous) {
      return
    }
    previous = now
    const listener = travel.riding ? travel.cabin : travel.feet
    const moving: { id: number; gap: number; track: Track; landed: boolean }[] = []
    function sample(id: number, point: Point) {
      const gap = distance(listener, point)
      if (gap >= range) {
        return
      }
      const movement = move(id, point, now)
      if (movement) {
        moving.push({ id, gap, ...movement })
      }
    }
    sampleStreet(travel, view, crowd, sample)
    for (const [id, track] of tracks) {
      if (track.at !== now) {
        tracks.delete(id)
      }
    }
    moving.sort((a, b) => a.gap - b.gap)
    const limit = moving[0]?.id === 0 ? 6 : 5
    for (const { id, gap, track, landed } of moving.slice(0, limit)) {
      if (landed) {
        play(mix(id, track, listener, gap))
      }
    }
  }
}
