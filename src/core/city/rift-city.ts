// Every coordinate is a world pixel. Only the camera converts to display pixels.
export type Point = readonly [x: number, y: number]
export function ground(x: number, y: number): Point {
  return [x, y]
}
export function depth(p: Point) {
  return p[1]
}
export const bounds = { width: 2048, height: 1280 }
export const spawn = ground(600, 556)
export const cable = {
  west: ground(790, 370),
  east: ground(1296, 446),
  from: ground(790, 269),
  to: ground(1296, 345),
  sag: 38,
}
export const westEdge = 830
export const eastEdge = 1240
// [left, width, north edge, south edge]. The outer verge frames the paving.
export const islands = [
  [56, westEdge - 56, 291, 1193],
  [eastEdge, 750, 361, 1132],
] as const
export const westCrossing = westEdge - 222
export const eastCrossing = eastEdge + 123
export const avenue = 645
export const boardwalk = 1020
export const bollards = [126, 319, 553, 760, 1301, 1522, 1774, 1900].flatMap((x) => [
  ground(x, 605),
  ground(x, 686),
])

interface Landmark {
  district: string
  door: Point
  name: string
}
function place(district: string, name: string, x: number, row: number): Landmark {
  return { district, name, door: ground(x, row) }
}
export const places = [
  place('Old Town', 'Station Square', 600, 556),
  place('Old Town', 'Central Station', 519, 431),
  place('Old Town', 'Market Row', 250, 465),
  place('Old Town', 'Casino', 332, 970),
  place('Old Town', 'Corner Diner', 635, 970),
  place('Old Town', 'Cliffside Court', 525, 1132),
  place('Crossings', 'Red Bridge', 1035, avenue),
  place('Crossings', 'Swing Bridge', 1035, boardwalk),
  place('Crossings', 'West Cable Car', 790, 370),
  place('Crossings', 'East Cable Car', 1296, 446),
  place('The Works', 'The Foundry', 1540, 566),
  place('The Works', 'The Scrapyard', 1812, 565),
  place('The Works', 'Mill Street', 1652, 970),
  place('The Works', 'Fire Station', 1410, 970),
  place('The Works', 'The Spillway', 1536, 1095),
]
export const fountain = ground(506, 517)
export const spillway = ground(1536, 1144)
// [painter, left, street edge, width, solid depth]
export const buildings = [
  ['station', 380, 414, 270, 159],
  ['shops', 119, 435, 255, 166],
  ['casino', 168, 950, 298, 164],
  ['diner', 550, 950, 166, 104],
  ['arena', 1380, 548, 315, 203],
  ['yard', 1730, 540, 160, 87],
  ['fire', 1320, 950, 196, 126],
  ['mill', 1546, 950, 238, 195],
] as const
export const props = {
  stall: [
    [361, 509],
    [678, 480],
    [751, 480],
    [224, 515],
  ],
  lamp: [
    [390, 448],
    [652, 435],
    [402, 588],
    [782, 587],
    [161, 555],
    [108, 700],
    [489, 962],
    [776, 1001],
    [1273, 593],
    [1363, 555],
    [1718, 564],
    [1820, 843],
    [1280, 999],
    [1608, 1091],
  ],
  flowers: [
    [429, 580],
    [693, 580],
    [600, 435],
    [260, 958],
    [405, 958],
    [1573, 969],
    [1400, 1076],
  ],
  bench: [
    [492, 586],
    [290, 560],
    [682, 1086],
    [1460, 587],
    [1665, 1091],
  ],
  tree: [
    [323, 556],
    [726, 405],
    [139, 591],
    [115, 840],
    [510, 897],
    [760, 923],
    [289, 1088],
    [722, 1131],
    [1340, 508],
    [1274, 824],
    [1850, 738],
    [1777, 1082],
    [1352, 1091],
    [1934, 583],
  ],
  tower: [
    [790, 350],
    [1296, 426],
  ],
} as const
export const people: Point[][] = [
  [ground(407, 485), ground(447, 457), ground(613, 457)],
  [ground(596, 483), ground(609, 490), ground(731, 528)],
  [ground(440, 431)],
  [ground(558, 435)],
  [ground(390, 538)],
  [ground(372, 544)],
  [ground(657, 619), ground(529, 619)],
  [ground(274, 483), ground(150, 482)],
  [ground(315, 978), ground(197, 989)],
  [ground(382, 972)],
  [ground(458, 983), ground(610, 985)],
  [ground(528, 1147), ground(575, 1121)],
  [ground(667, 974)],
  [ground(754, 655), ground(1250, 655)],
  [ground(969, 634), ground(1290, 634)],
  Array.from({ length: 11 }, (_, i) => ground(835 + 40 * i, boardwalk)),
  [ground(1267, 559), ground(1267, 459)],
  [ground(1384, 976), ground(1538, 978)],
  [ground(1496, 565)],
  [ground(1578, 568)],
  [ground(1666, 604), ground(1917, 577)],
  [ground(1703, 976)],
  // Partners approach their first meeting from different directions.
  [ground(681, 534), ground(642, 534)],
  [ground(708, 566), ground(697, 545), ground(671, 533)],
  [ground(1537, 595), ground(1627, 595), ground(1537, 595)],
  [ground(1575, 621), ground(1665, 621), ground(1575, 621)],
  // Opposing patrols approach the south crossing from opposite ends.
  [ground(378, 647), ground(562, 647)],
  [ground(822, 657), ground(638, 657)],
  // A Crosswalk visitor occasionally meets the Foundry patrol in the east.
  [ground(1890, 659), ground(1650, 659)],
  // Market shoppers and station commuters. Keep existing room IDs stable.
  [ground(205, 460), ground(120, 470)],
  [ground(235, 478), ground(173, 486)],
  [ground(505, 449), ground(413, 448)],
  [ground(555, 468), ground(450, 468)],
]

export const focusHeight = 19
export const streetSpeed = 132

// Limit the field of view on both axes, including ultrawide and rotated devices.
export function streetScale(width: number, height: number) {
  return Math.max(1.95, width / 512, height / 366)
}
