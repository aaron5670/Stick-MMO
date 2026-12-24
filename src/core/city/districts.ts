// Street surface limits. The bevel removes the same triangles in the renderer and foot mask.
export const islands = [
  // West and east banks, two bridge approaches, casino, nightlife and The Estates.
  [72, 105, 1494, 1090, 78],
  [2602, 105, 4024, 1090, 78],
  [72, 1180, 960, 1450, 56],
  [3136, 1180, 4024, 1450, 56],
  [1610, 805, 2486, 1770, 90],
  [1370, 1140, 2726, 1500, 70],
  [72, 1610, 1494, 2470, 78],
  [2602, 1610, 4024, 2470, 78],
] as const
export const canal = [815, 295, 1050, 1090] as const
export const roads = [
  [150, 645, 815, 645],
  [1050, 645, 1494, 645],
  [2602, 645, 3946, 645],
  [150, 1020, 815, 1020],
  [1050, 1020, 1410, 1020],
  [2686, 1020, 3946, 1020],
  [150, 645, 150, 1020],
  [1410, 645, 1410, 1020],
  [2686, 645, 2686, 1020],
  [3946, 645, 3946, 1020],
  [146, 1300, 1370, 1300],
  [2726, 1300, 3950, 1300],
  [158, 1700, 1410, 1700],
  [158, 2040, 1410, 2040],
  [158, 1700, 158, 2040],
  [1410, 1700, 1410, 2040],
] as const
// Ordered ends of each deck, plus half width. Landings overlap where paths form T junctions.
export const bridges = [
  ['road', 815, 645, 1050, 645, 33],
  ['wood', 815, 1020, 1050, 1020, 27],
  ['wood', 1494, 645, 2602, 645, 36],
  ['stone', 2048, 645, 2048, 805, 45],
  ['arch', 960, 1300, 1370, 1300, 42],
  ['arch', 2726, 1300, 3136, 1300, 42],
  ['wood', 1494, 2140, 2602, 2140, 36],
  ['stone', 2048, 1770, 2048, 2140, 45],
  ...[200, 3896].flatMap(
    (x) =>
      [
        ['wood', x, 1090, x, 1180, 35],
        ['wood', x, 1450, x, 1610, 35],
      ] as const
  ),
  ...[720, 3376].flatMap(
    (x) =>
      [
        ['stone', x, 1090, x, 1180, 44],
        ['stone', x, 1450, x, 1610, 44],
      ] as const
  ),
] as const

// Facade key, left edge, street edge, width and blocked depth. Tall roof signs overhang the footprint.
const casino = ['casino', 1858, 1250, 320, 138] as const
export const casinoDoor = [casino[1] + casino[3] / 2, casino[2]] as const
export const buildings = [
  ['station', 380, 414, 270, 159],
  ['shops', 119, 435, 255, 166],
  ['train', 698, 232, 206, 64],
  ['train', 907, 232, 206, 64],
  ['gables', 242, 927, 337, 196],
  ['cafe', 645, 880, 87, 46],
  ['bar', 1140, 932, 174, 122],
  ['gables', 1110, 508, 300, 177],
  ['cafe', 1128, 582, 68, 31],
  ['cafe', 1272, 582, 68, 31],
  ['containers', 2850, 267, 166, 83],
  ['containers', 3025, 267, 166, 83],
  ['containers', 3680, 252, 174, 88],
  ['police', 3400, 254, 123, 44],
  ['arena', 3080, 548, 315, 203],
  ['yard', 3500, 540, 319, 140],
  ['containers', 2750, 438, 128, 79],
  ['fire', 3020, 950, 196, 126],
  ['mill', 3246, 950, 238, 195],
  ['dive', 2745, 932, 211, 126],
  ['bike', 3580, 902, 76, 27],
  ['chopper', 3668, 902, 76, 27],
  ['police', 3770, 902, 127, 49],
  ['containers', 3630, 790, 135, 80],
  ['containers', 3774, 790, 135, 80],
  casino,
  ['pawn', 2330, 1310, 148, 112],
  ['club', 272, 1965, 268, 134],
  ['motel', 725, 1930, 230, 129],
  ['chapel', 1120, 1965, 190, 113],
  ['car', 720, 1990, 78, 27],
  ['diner', 568, 2240, 226, 114],
  ['cafe', 1052, 2260, 90, 42],
  ['cafe', 1210, 2260, 90, 42],
  ['gate', 3190, 1790, 372, 0],
  ['green', 2742, 1885, 204, 88],
  ['rose', 2995, 1905, 197, 88],
  ['aqua', 3475, 1905, 214, 88],
  ['yellow', 3740, 1870, 200, 88],
  ['blue', 2730, 2100, 201, 88],
  ['rose', 3755, 2115, 186, 88],
  ['awning', 2890, 2350, 221, 88],
  ['green', 3480, 2340, 207, 88],
  ['pool', 3170, 2150, 265, 105],
  ['cafe', 3000, 2070, 97, 46],
  ['birds', 3560, 2058, 59, 12],
  ['laundry', 2740, 1720, 131, 12],
  ['laundry', 3736, 1715, 131, 12],
  ['laundry', 3170, 2380, 131, 12],
  ['birds', 2820, 2300, 58, 12],
  ['cafe', 3795, 2350, 86, 40],
] as const
export const palms = [
  [1500, 1255],
  [1560, 1420],
  [1680, 1240],
  [1802, 1240],
  [2234, 1230],
  [1815, 1370],
  [2225, 1370],
  [2320, 1510],
  [1700, 1580],
  [2590, 1390],
] as const
export const carpets = [
  [...casinoDoor, 84],
  [2404, 1310, 56],
  [406, 1965, 76],
  [1215, 1965, 47],
] as const
export const ropes = carpets.flatMap(([x, y, w]) =>
  w > 70 ? [-1, 1].map((side) => [x + side * (w / 2 + 20), y + 29, side * 36] as const) : []
)
export const wheel = [2018, 1510] as const
