import type { StreetLine } from '../../core/city/pedestrians.ts'
import type { Point } from '../../core/city/rift-city.ts'

interface Beat {
  greet?: boolean
  line?: [speaker: number, cue: StreetLine]
  slots: Point[]
  wait: number
}
export interface CityEvent {
  beats: Beat[]
  cooldown: number
  id: string
  intensity: number
  minimum: number
  ordered?: boolean
  pool: number[]
  weight: number
}

export const events: CityEvent[] = [
  {
    id: 'stall-line',
    pool: [-2, -7, -8],
    weight: 5,
    cooldown: 72_000,
    intensity: 2,
    minimum: 2,
    beats: [
      {
        slots: [
          [675, 496],
          [653, 516],
          [631, 536],
        ],
        line: [0, 'hello'],
        wait: 3200,
      },
      {
        slots: [
          [748, 498],
          [675, 496],
          [653, 516],
        ],
        line: [1, 'wallet'],
        wait: 2600,
      },
      {
        slots: [
          [775, 535],
          [748, 498],
          [675, 496],
        ],
        line: [0, 'tip'],
        wait: 2200,
      },
    ],
  },
  {
    id: 'fountain-loop',
    pool: [-2, -7, -8],
    weight: 4,
    cooldown: 66_000,
    intensity: 2,
    minimum: 2,
    beats: [
      {
        slots: [
          [568, 456],
          [531, 457],
          [494, 455],
        ],
        wait: 4200,
        greet: true,
      },
      {
        slots: [
          [604, 536],
          [605, 499],
          [598, 462],
        ],
        wait: 600,
      },
      {
        slots: [
          [552, 565],
          [514, 567],
          [476, 565],
        ],
        wait: 2800,
        greet: true,
      },
    ],
  },
  {
    id: 'diner-outing',
    pool: [-11, -12, -9],
    weight: 4,
    cooldown: 84_000,
    intensity: 2,
    minimum: 2,
    beats: [
      {
        slots: [
          [582, 2270],
          [618, 2267],
          [653, 2275],
        ],
        wait: 5600,
        greet: true,
      },
      {
        slots: [
          [393, 2288],
          [429, 2285],
          [464, 2293],
        ],
        wait: 700,
      },
      {
        slots: [
          [282, 2265],
          [321, 2270],
          [359, 2267],
        ],
        wait: 3000,
        greet: true,
      },
    ],
  },
  {
    id: 'sideline',
    pool: [-11, -12, -9],
    weight: 3,
    cooldown: 80_000,
    intensity: 1,
    minimum: 2,
    beats: [
      {
        slots: [
          [460, 2396],
          [501, 2399],
          [542, 2396],
        ],
        line: [0, 'bet'],
        wait: 3800,
      },
      {
        slots: [
          [530, 2404],
          [571, 2407],
          [612, 2404],
        ],
        line: [1, 'hoop'],
        wait: 3000,
      },
      {
        slots: [
          [482, 2402],
          [523, 2405],
          [564, 2402],
        ],
        line: [0, 'ref'],
        wait: 4100,
      },
    ],
  },
  {
    id: 'bridge-stroll',
    pool: [-14, -15],
    weight: 3,
    cooldown: 96_000,
    intensity: 1,
    minimum: 2,
    beats: [
      {
        slots: [
          [806, 651],
          [780, 633],
        ],
        wait: 1800,
        greet: true,
      },
      {
        slots: [
          [1035, 669],
          [1009, 663],
        ],
        wait: 4400,
      },
      {
        slots: [
          [1268, 651],
          [1242, 633],
        ],
        wait: 1200,
      },
    ],
  },
  {
    id: 'shift-break',
    ordered: true,
    pool: [-21, -17, -18],
    weight: 3,
    cooldown: 85_000,
    intensity: 1,
    minimum: 2,
    beats: [
      {
        slots: [
          [3218, 582],
          [3255, 583],
          [3290, 578],
        ],
        wait: 2900,
        line: [0, 'helmets'],
      },
      {
        slots: [
          [3140, 603],
          [3176, 604],
          [3212, 599],
        ],
        wait: 2700,
        line: [0, 'drinks'],
      },
      {
        slots: [
          [2982, 710],
          [2998, 690],
          [3004, 658],
        ],
        wait: 250,
      },
      {
        slots: [
          [2840, 963],
          [2880, 961],
          [2920, 965],
        ],
        wait: 2800,
        greet: true,
      },
    ],
  },

  {
    id: 'borrowed-time',
    pool: [-37, -35],
    ordered: true,
    minimum: 2,
    weight: 5,
    cooldown: 68_000,
    intensity: 1,
    beats: [
      {
        slots: [
          [2075, 1330],
          [2118, 1335],
        ],
        line: [0, 'watch'],
        wait: 2800,
      },
      {
        slots: [
          [2360, 1344],
          [2404, 1344],
        ],
        line: [1, 'pawn'],
        wait: 2700,
      },
      {
        slots: [
          [2120, 1350],
          [2160, 1352],
        ],
        line: [0, 'time'],
        wait: 2900,
      },
    ],
  },
  {
    id: 'star-witness',
    pool: [-40, -41],
    ordered: true,
    minimum: 2,
    weight: 5,
    cooldown: 76_000,
    intensity: 2,
    beats: [
      {
        slots: [
          [840, 1970],
          [885, 1975],
        ],
        line: [1, 'vows'],
        wait: 2900,
      },
      {
        slots: [
          [926, 2005],
          [967, 2000],
        ],
        line: [0, 'bribe'],
        wait: 2300,
      },
      {
        slots: [
          [1150, 2010],
          [1195, 2010],
        ],
        line: [1, 'blind'],
        wait: 3000,
      },
    ],
  },
  {
    id: 'pool-membership',
    pool: [-42, -43],
    ordered: true,
    minimum: 2,
    weight: 5,
    cooldown: 72_000,
    intensity: 1,
    beats: [
      {
        slots: [
          [3360, 1968],
          [3320, 1972],
        ],
        line: [0, 'rent'],
        wait: 2650,
      },
      {
        slots: [
          [3460, 2060],
          [3468, 2100],
        ],
        line: [1, 'chair'],
        wait: 2500,
      },
      {
        slots: [
          [3390, 2186],
          [3345, 2190],
        ],
        line: [0, 'flamingo'],
        wait: 3000,
      },
    ],
  },
]
