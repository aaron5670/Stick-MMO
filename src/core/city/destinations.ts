import type { Point } from './rift-city.ts'

// Each walker arrives along their original street, then chooses a destination
// across the block on each trip. All links between the two groups are walkable.
// Neighbours can share a clock without sharing a path.
export interface Routine {
  depart: number
  dwell?: readonly [minimum: number, spread: number]
  far: Point[]
  interval: number
  near: Point[]
  partner?: number
}

function side(first: Point, second: Point, third: Point) {
  return [first, second, third]
}

function visits(
  id: number,
  depart: number,
  interval: number,
  near: Point[],
  far: Point[],
  partner?: number,
  dwell?: Routine['dwell']
): [number, Routine] {
  return [id, { depart, interval, near, far, partner, dwell }]
}

export const routines = new Map<number, Routine>([
  // Station, stalls and market
  visits(
    -1,
    11_500,
    8400,
    side([474, 451], [494, 432], [417, 465]),
    side([613, 457], [580, 465], [632, 448])
  ),
  visits(-2, 5650, 6150, side([577, 481], [601, 500], [613, 545]), side([731, 528], [752, 498], [700, 496])),
  visits(-7, 3658, 6050, side([657, 619], [647, 624], [680, 615]), side([529, 619], [472, 615], [511, 635])),
  visits(-8, 4800, 5600, side([275, 480], [306, 489], [266, 454]), side([150, 482], [174, 454], [118, 498])),
  // The Strip, diner and court
  visits(
    -9,
    4550,
    6500,
    side([347, 2269], [295, 2286], [341, 2334]),
    side([197, 2279], [163, 2257], [220, 2340])
  ),
  visits(
    -11,
    7500,
    8800,
    side([435, 2274], [482, 2300], [467, 2345]),
    side([630, 2265], [694, 2273], [611, 2348])
  ),
  visits(
    -12,
    3300,
    5600,
    side([470, 2402], [535, 2445], [490, 2440]),
    side([648, 2389], [575, 2411], [652, 2434])
  ),
  // The bridge decks and their approaches
  visits(
    -14,
    12_500,
    13_600,
    side([754, 655], [788, 628], [727, 641]),
    side([1250, 655], [1300, 636], [1280, 671])
  ),
  visits(
    -15,
    8300,
    10_400,
    side([894, 666], [969, 634], [851, 627]),
    side([1290, 634], [1270, 664], [1310, 646])
  ),
  visits(
    -16,
    16_400,
    18_000,
    side([777, 1018], [835, 1010], [761, 1032]),
    side([1235, 1020], [1322, 1031], [1305, 1009])
  ),
  // Cable car, fire station and scrapyard
  visits(
    -17,
    5100,
    6200,
    side([2989, 580], [3030, 554], [3019, 606]),
    side([2967, 459], [3007, 468], [2985, 443])
  ),
  visits(
    -18,
    6400,
    8150,
    side([3084, 976], [3111, 1015], [3069, 1044]),
    side([3238, 978], [3363, 988], [3202, 1061])
  ),
  visits(
    -21,
    10_700,
    11_400,
    side([3366, 604], [3316, 596], [3345, 595]),
    side([3602, 574], [3575, 590], [3540, 578])
  ),
  // Crew partners leave together. The two visiting rivals keep their own time.
  visits(-23, 5100, 4950, side([624, 492], [613, 524], [643, 553]), side([673, 534], [733, 536], [716, 504])),
  visits(
    -24,
    5200,
    4950,
    side([686, 494], [649, 528], [676, 550]),
    side([713, 538], [768, 544], [757, 501]),
    -23
  ),
  visits(
    -25,
    7610,
    5750,
    side([3327, 595], [3290, 578], [3308, 616]),
    side([3237, 595], [3195, 566], [3184, 560])
  ),
  visits(
    -26,
    7650,
    5750,
    side([3365, 621], [3328, 584], [3346, 621]),
    side([3275, 621], [3230, 571], [3218, 631]),
    -25
  ),
  visits(-27, 7670, 9400, side([378, 647], [367, 665], [409, 618]), side([562, 647], [575, 631], [547, 668])),
  visits(-28, 7670, 9400, side([822, 657], [832, 633], [790, 666]), side([638, 657], [642, 640], [630, 623])),
  visits(
    -29,
    12_400,
    11_050,
    side([3590, 659], [3550, 690], [3564, 631]),
    side([3350, 659], [3376, 640], [3330, 611])
  ),
  // Leave the stall and station in staggered pairs. Some stops fan out for solo visits.
  visits(
    -30,
    4000,
    6650,
    side([223, 451], [238, 446], [193, 449]),
    side([115, 463], [142, 448], [99, 460]),
    undefined,
    [3300, 650]
  ),
  visits(
    -31,
    4250,
    6650,
    side([250, 471], [295, 478], [255, 482]),
    side([168, 485], [176, 470], [132, 490]),
    -30,
    [3300, 650]
  ),
  visits(
    -32,
    5600,
    7300,
    side([502, 451], [520, 445], [495, 454]),
    side([410, 449], [425, 446], [401, 456]),
    undefined,
    [3050, 1050]
  ),
  visits(
    -33,
    5900,
    7300,
    side([530, 465], [552, 462], [563, 456]),
    side([456, 470], [463, 464], [437, 469]),
    -32,
    [3050, 1050]
  ),
])
