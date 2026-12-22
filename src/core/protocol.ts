import type { Bearing } from './city/bearing.ts'
import type { Decision, TableView } from './city/blackjack.ts'
import type { FortuneAction, FortuneView } from './city/fortune.ts'
import type { Reaction } from './city/pedestrians.ts'
import type { Pose, Shot } from './city/pistol.ts'
import type { Point } from './city/rift-city.ts'
import type { WheelAction, WheelView } from './city/roulette.ts'
import type { Travel } from './city/travel.ts'
import type { Witness } from './city/witnesses.ts'

export const roomName = 'lobby'
export interface LobbyState {
  online: number
}

export const tickMs = 50
export const maxHp = 100
export const respawnTicks = 3000 / tickMs

// Keep the final contact and stagger visible before removing the figure.
export function defeated(tick: number, respawnTick?: number) {
  return respawnTick !== undefined && tick >= respawnTick - respawnTicks + 4
}
type Movement = { axis: Point; indoor?: boolean } | { path: Point[]; ride: boolean }
export type Command = Movement & { seq: number }
export type Neighbour = [
  id: number,
  x: number,
  y: number,
  riding: boolean,
  angle?: number | null,
  weapon?: true | 'ak' | 'rpg' | 'shotgun',
]

export type Scores = [id: number, points: number][]

export interface Finale {
  impact: number
  restart: number
  winner: number
}

export interface Snapshot {
  ack: number
  akAt?: number
  akPickup?: Point
  blackjack?: TableView
  casino?: Point
  changed: Neighbour[]
  distantLeader?: readonly [id: number, direction: Bearing]
  down?: number[]
  feet: Point
  finale?: Finale
  fortune?: FortuneView
  guests?: [number, Point, number?, Point?][]
  healing?: { at: number; amount: number }
  hearts?: Point[]
  hp?: number
  id: number
  kills?: number
  orbAt?: number
  orbPickup?: Point
  reactions?: Reaction[]
  remaining: number
  removed: number[]
  respawnTick?: number
  riding: boolean
  roulette?: WheelView
  rpgAt?: number
  rpgPickup?: Point
  scores?: Scores
  seat?: number
  shotgunAt?: number
  shotgunPickup?: Point
  shots?: [number, Shot][]
  tick: number
  waiting: boolean
  witnesses?: Witness[]
}

export interface StreetView extends Omit<Snapshot, 'changed' | 'removed'> {
  ackTick?: number
  nearby: Map<number, Neighbour>
  routineMs?: number
}

// Only the online room carries movement acknowledgements. Both simulations
// supply the same render data, with player zero reserved for standalone play.
export type StreetFrame = Pick<
  StreetView,
  | 'distantLeader'
  | 'down'
  | 'finale'
  | 'kills'
  | 'healing'
  | 'hearts'
  | 'hp'
  | 'id'
  | 'nearby'
  | 'shotgunAt'
  | 'shotgunPickup'
  | 'akAt'
  | 'akPickup'
  | 'orbAt'
  | 'orbPickup'
  | 'rpgAt'
  | 'rpgPickup'
  | 'witnesses'
  | 'reactions'
  | 'respawnTick'
  | 'routineMs'
  | 'shots'
  | 'tick'
>

export interface Solo {
  advance: (travel: Travel, dt: number, input: Point) => StreetFrame
  hit: (shot: Shot, travel: Travel) => void
  reset: () => void
  targets: (positions: Point[]) => Iterable<[number, Point]>
}

export interface CityLink {
  blackjack: (decision: Decision) => void
  fire: (cursor: Point, viewTick: number) => void
  fortune: (action: FortuneAction) => void
  latest: () => StreetView | undefined
  look: (angle: number | undefined) => void
  roulette: (action: WheelAction) => void
  sample: () => StreetView | undefined
  seat: (index: number | null) => void
  send: (movement: Movement) => number
  visit: (inside: boolean) => void
}

export interface Pistol {
  fire: (offset: Point) => boolean
  holdMouse: (pressed: boolean) => void
  holster: () => void
  paint: PaintPistol
  track: (offset?: Point) => void
}

export type Footsteps = (travel: Travel, view: StreetFrame, crowd: Point[]) => void

export type PaintPistol = (travel: Travel, view: StreetFrame, crowd: Point[]) => Map<number, Pose>
