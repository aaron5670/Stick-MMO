import { cityMask } from './collision.ts'
import { createNavigation, distance } from './navigation.ts'
import type { Point } from './rift-city.ts'
import {
  avenue,
  boardwalk,
  bounds,
  cable,
  eastCrossing,
  eastEdge,
  places,
  spawn,
  streetSpeed,
  westCrossing,
  westEdge,
} from './rift-city.ts'

export function closestPlace(feet: Point) {
  return places.reduce((best, place) =>
    distance(feet, place.door) < distance(feet, best.door) ? place : best
  )
}

export function approach(a: Point, b: Point, amount: number): Point {
  const length = distance(a, b)
  if (length <= amount) {
    return b
  }
  return [a[0] + ((b[0] - a[0]) * amount) / length, a[1] + ((b[1] - a[1]) * amount) / length]
}

// Resolve each component independently so pushing into a wall slides along it
// without the old automatic 45 degree turn. Sweep every crossed pixel.
export function steer(
  clear: (a: Point, b: Point) => boolean,
  feet: Point,
  axis: Point,
  amount: number
): Point {
  const step = amount / Math.hypot(...axis)
  const x = feet[0] + step * axis[0]
  const y = feet[1] + step * axis[1]
  const next: Point = [x, y]
  if (clear(feet, next)) {
    return next
  }
  if (axis[0] && clear(feet, [x, feet[1]])) {
    return [x, feet[1]]
  }
  if (axis[1] && clear(feet, [feet[0], y])) {
    return [feet[0], y]
  }
  return feet
}

// Hold at each stop for boarding, then ease the cabin along the hanging wire.
const legSeconds = 4
function progress(time: number) {
  const phase = (time / legSeconds) % 2
  const t = Math.max(0, Math.min(1, (Math.min(phase, 2 - phase) - 0.1) / 0.8))
  return (1 - Math.cos(t * Math.PI)) / 2
}
function cabinAt(t: number): Point {
  const { from, to, sag } = cable
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + 4 * sag * t * (1 - t)]
}

function nearestDock(feet: Point) {
  return distance(feet, cable.west) <= distance(feet, cable.east) ? cable.west : cable.east
}

export function createTravel(
  nav = createNavigation(bounds, cityMask()),
  start = spawn,
  available: (point: Point) => boolean = () => true,
  landing: (dock: Point) => Point = (dock) => dock
) {
  let time = 0
  let feet = start
  let path: Point[] = []
  let boarding: Point | undefined
  let ridingTo: Point | undefined
  let stride = 0

  function stop() {
    path.length = 0
    boarding = undefined
  }
  // Where a marked crossing is directly reachable from both ends, it keeps a
  // bridge approach clear of the market stalls, lamps and pedestrian furniture.
  function approachDeck(from: Point, to: Point) {
    const deckPoint = from[0] >= westEdge && from[0] <= eastEdge ? from : to
    const streetPoint = from === deckPoint ? to : from
    if (deckPoint[0] < westEdge || deckPoint[0] > eastEdge || nav.clear(from, to)) {
      return nav.route(from, to)
    }
    const lane = deckPoint[1] < (avenue + boardwalk) / 2 ? avenue : boardwalk
    const crossing: Point = [Math.max(westCrossing, Math.min(eastCrossing, streetPoint[0])), lane]
    if (nav.clear(from, crossing) && nav.clear(crossing, to)) {
      return [crossing, to]
    }
    return nav.route(from, to)
  }
  function walkingRoute(to: Point) {
    // When traversing the whole gap, approach the middle of the chosen deck.
    // Keep direct taps on either deck and the street itself unrestricted.
    if (Math.min(feet[0], to[0]) >= westEdge || Math.max(feet[0], to[0]) <= eastEdge || nav.clear(feet, to)) {
      return approachDeck(feet, to)
    }
    const deck = feet[1] + to[1] > avenue + boardwalk ? boardwalk : avenue
    const via: Point = [(westEdge + eastEdge) / 2, deck]
    const first = approachDeck(feet, via)
    const second = approachDeck(via, to)
    return first.length && second.length ? [...first, ...second] : []
  }
  function follow(route: Point[], rideCable: boolean) {
    if (ridingTo || !route.length) {
      return false
    }
    const end = route.at(-1)
    if (rideCable && end) {
      const dock = nearestDock(end)
      if (distance(end, dock) !== 0) {
        return false
      }
      boarding = dock
    } else {
      boarding = undefined
    }
    path = route
    return true
  }

  function walk(to: Point) {
    return !ridingTo && follow(walkingRoute(to), false)
  }
  function ride() {
    return !ridingTo && follow(walkingRoute(nearestDock(feet)), true)
  }

  function clear(from: Point, to: Point) {
    return nav.clear(from, to) && available(to)
  }

  function move(axis: Point, speed: number) {
    const before = feet
    if (axis[0] || axis[1]) {
      stop()
      feet = steer(clear, feet, axis, speed)
    } else if (path.length) {
      const next = approach(feet, path[0], speed)
      if (!available(next)) {
        stop()
        return
      }
      feet = next
      if (feet === path[0]) {
        path.shift()
      }
    }
    stride += distance(before, feet)
  }

  function advance(seconds: number, axis: Point, elapsed = time + seconds) {
    time = elapsed
    const dock = progress(time + legSeconds / 2)
    let station: Point | undefined
    if (dock === 0) {
      station = cable.west
    }
    if (dock === 1) {
      station = cable.east
    }
    if (ridingTo) {
      if (station === ridingTo) {
        feet = landing(ridingTo)
        ridingTo = undefined
      }
      return
    }
    if (!(axis[0] || axis[1] || path.length || boarding)) {
      return
    }
    // Small substeps prevent low frame rates from skipping narrow kerbs.
    for (let remaining = seconds * streetSpeed; remaining > 0; remaining -= 1) {
      move(axis, Math.min(1, remaining))
    }
    if (boarding && station === boarding && !path.length) {
      ridingTo = station === cable.west ? cable.east : cable.west
      boarding = undefined
    }
  }

  // Online frames replace local simulation. Only trim the displayed route after
  // the server has processed the command that created it.
  function sync(position: Point, elapsed: number, riding: boolean, waiting: boolean, remaining?: number) {
    time = elapsed
    stride += distance(feet, position)
    feet = position
    const dock = nearestDock(position)
    const opposite = dock === cable.west ? cable.east : cable.west
    ridingTo = riding ? opposite : undefined
    if (remaining !== undefined) {
      path.splice(0, Math.max(0, path.length - remaining))
      boarding = waiting ? dock : undefined
    }
  }

  return {
    nav,
    follow,
    sync,
    walk,
    ride,
    stop,
    advance,
    get feet() {
      return feet
    },
    get path() {
      return path
    },
    get stride() {
      return stride
    },
    get cabin() {
      return cabinAt(progress(time + legSeconds / 2))
    },
    get riding() {
      return !!ridingTo
    },
    get waiting() {
      return !!boarding && !path.length
    },
    get terminal() {
      return Math.min(distance(feet, cable.west), distance(feet, cable.east)) <= 28
    },
  }
}

export type Travel = ReturnType<typeof createTravel>
