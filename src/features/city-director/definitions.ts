import type { Point } from '../../core/city/rift-city.ts'

interface Beat {
  greet?: boolean
  slots: Point[]
  wait: number
}
export interface CityEvent {
  beats: Beat[]
  cooldown: number
  id: string
  intensity: number
  minimum: number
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
        wait: 3200,
      },
      {
        slots: [
          [748, 498],
          [675, 496],
          [653, 516],
        ],
        wait: 2600,
      },
      {
        slots: [
          [775, 535],
          [748, 498],
          [675, 496],
        ],
        wait: 2000,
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
        wait: 3800,
      },
      {
        slots: [
          [530, 2404],
          [571, 2407],
          [612, 2404],
        ],
        wait: 3000,
      },
      {
        slots: [
          [482, 2402],
          [523, 2405],
          [564, 2402],
        ],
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
    pool: [-17, -21, -18],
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
        greet: true,
      },
      {
        slots: [
          [3140, 603],
          [3176, 604],
          [3212, 599],
        ],
        wait: 6200,
        greet: true,
      },
      {
        slots: [
          [3026, 569],
          [3240, 566],
          [3352, 600],
        ],
        wait: 400,
      },
    ],
  },
]
