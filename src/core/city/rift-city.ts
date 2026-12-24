import { casinoDoor } from './districts.ts'
// Every coordinate is a world pixel. Only the camera converts to display pixels.
export type Point = readonly [x: number, y: number]
export function ground(x: number, y: number): Point {
  return [x, y]
}
export function depth(p: Point) {
  return p[1]
}
export const bounds = { width: 4096, height: 2560 }
export const spawn = ground(600, 556)
export const cable = {
  west: ground(790, 370),
  east: ground(2996, 446),
  from: ground(790, 269),
  to: ground(2996, 345),
  sag: 38,
}
export const avenue = 645
export const boardwalk = 1020
export const bollards = [319, 553, 760, 3032, 3222, 3474, 3600].flatMap((x) => [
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
  place('Old Town', 'Last Call Bar', 1227, 954),
  place('Old Town', 'Canal Houses', 415, 955),
  place('House Island', 'Casino', casinoDoor[0], casinoDoor[1] + 16),
  place('House Island', 'Pawn Shop', 2404, 1332),
  place('House Island', 'Roulette Square', 2018, 1600),
  place('The Strip', 'Strip Club', 406, 1988),
  place('The Strip', 'Motel', 842, 1955),
  place('The Strip', 'Wedding Chapel', 1215, 1988),
  place('The Strip', 'Corner Diner', 604, 2260),
  place('The Strip', 'Cliffside Court', 525, 2422),
  place('The Estates', 'Trailer Park', 3376, 1800),
  place('The Estates', 'Infinity Pool', 3302, 2170),
  place('The Estates', 'Flamingo Lane', 3660, 2170),
  place('Crossings', 'West Arch', 1165, 1300),
  place('Crossings', 'East Arch', 2931, 1300),
  place('Crossings', 'North Walk', 2048, 645),
  place('Crossings', 'South Walk', 2048, 2140),
  place('The Works', 'Dive Bar', 2850, 955),
  place('Crossings', 'Red Bridge', 1035, avenue),
  place('Crossings', 'Swing Bridge', 1035, boardwalk),
  place('Crossings', 'West Cable Car', 790, 370),
  place('Crossings', 'East Cable Car', 2996, 446),
  place('The Works', 'The Foundry', 3240, 566),
  place('The Works', 'The Scrapyard', 3512, 565),
  place('The Works', 'Mill Street', 3352, 970),
  place('The Works', 'Fire Station', 3110, 970),
  place('The Works', 'The Spillway', 3236, 1060),
]
export const fountain = ground(506, 517)
export const spillway = ground(3236, 1110)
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
    [2973, 593],
    [3063, 555],
    [3418, 564],
    [3520, 843],
    [2970, 999],
    [3308, 1060],
    [120, 220],
    [680, 263],
    [1185, 346],
    [1430, 560],
    [1090, 970],
    [1360, 960],
    [2730, 558],
    [2930, 560],
    [3860, 570],
    [3630, 927],
    [2780, 968],
    [2950, 970],
    [115, 1250],
    [434, 1250],
    [846, 1240],
    [420, 1420],
    [851, 1400],
    [3280, 1240],
    [3620, 1250],
    [3950, 1260],
    [3230, 1400],
    [3730, 1410],
    [1460, 1230],
    [1660, 1430],
    [1870, 885],
    [2240, 885],
    [2285, 1250],
    [2515, 1350],
    [2590, 1240],
    [1860, 1660],
    [2180, 1660],
    [220, 1990],
    [600, 1980],
    [1046, 1980],
    [1346, 1980],
    [331, 2200],
    [849, 2280],
    [984, 2300],
    [1360, 2350],
    [2750, 201],
    [3280, 280],
    [3610, 285],
    [3950, 255],
    [1170, 190],
    [1330, 190],
    [1710, 1060],
    [2400, 1060],
    [1760, 1695],
    [2336, 1695],
    [2790, 1940],
    [3130, 1930],
    [3540, 1950],
    [3920, 1930],
    [3160, 2300],
    [3720, 2350],
  ],
  flowers: [
    [429, 580],
    [693, 580],
    [600, 435],
    [260, 938],
    [480, 938],
    [3273, 969],
    [3100, 1082],
    [1660, 1350],
    [2210, 1280],
    [255, 1972],
    [552, 1972],
    [1108, 1979],
    [1300, 1978],
    [966, 2350],
    [1350, 2350],
    [2900, 1930],
    [3800, 1900],
    [1850, 1700],
    [2246, 1700],
    [1700, 1110],
    [1900, 1000],
    [2150, 1000],
    [2370, 1110],
    [1348, 228],
  ],
  bench: [
    [492, 586],
    [290, 560],
    [682, 2376],
    [3160, 587],
    [3365, 1060],
    [540, 1410],
    [3510, 1410],
    [1670, 1420],
    [2260, 1430],
    [996, 2400],
    [1280, 2400],
    [1320, 180],
    [1810, 1680],
    [2280, 1680],
    [1680, 1000],
    [2376, 1000],
    [2900, 317],
    [3815, 318],
    [3050, 2160],
    [3500, 2160],
  ],
  tree: [
    [323, 556],
    [716, 409],
    [139, 591],
    [96, 840],
    [605, 897],
    [765, 923],
    [289, 2378],
    [722, 2421],
    [3040, 508],
    [2972, 824],
    [3560, 759],
    [3477, 1060],
    [3052, 1060],
    [3880, 560],
    [185, 209],
    [1170, 240],
    [225, 743],
    [742, 765],
    [1094, 450],
    [1468, 920],
    [1380, 253],
    [2730, 286],
    [2800, 279],
    [3600, 240],
    [3850, 345],
    [3985, 530],
    [3810, 967],
    [355, 1400],
    [785, 1240],
    [3310, 1390],
    [3770, 1230],
    [645, 1940],
    [1340, 1910],
    [621, 1815],
    [1040, 1830],
    [272, 1810],
    [1800, 1070],
    [2250, 1070],
    [2670, 400],
    [3975, 387],
    [3240, 241],
    [3900, 260],
    [376, 150],
    [662, 201],
    [1440, 385],
    [960, 2360],
    [110, 2190],
    [372, 2170],
    [455, 2200],
    [968, 2220],
    [1365, 2220],
    [2680, 1870],
    [2970, 1740],
    [3704, 1750],
    [3950, 2060],
    [2915, 2170],
    [3650, 2150],
    [3420, 2370],
    [2710, 2340],
  ],
  tower: [
    [790, 350],
    [2996, 426],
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
  [ground(315, 2268), ground(197, 2279)],
  [ground(382, 2262)],
  [ground(458, 2273), ground(610, 2275)],
  [ground(528, 2437), ground(575, 2411)],
  [ground(667, 2264)],
  [ground(754, 655), ground(1250, 655)],
  [ground(792, 385), ground(798, 530), ground(800, 632), ground(1070, 632)], // Bridge passenger
  [ground(445, 990), ground(710, 1020), ground(1160, 1020), ground(1220, 965)], // Canal regular
  [ground(2967, 559), ground(2967, 459), ground(2950, 440), ground(2950, 297), ground(3550, 290)], // Cable worker via impound
  [ground(2790, 978), ground(3050, 989), ground(3320, 1024), ground(3395, 982)], // Dive Bar to Mill Street
  [ground(3196, 565)],
  [ground(3278, 568)],
  [ground(3210, 580), ground(3290, 590), ground(3480, 570)], // Shift inspector
  [ground(3403, 976)],
  // Partners approach their first meeting from different directions.
  [ground(681, 534), ground(642, 534)],
  [ground(708, 566), ground(697, 545), ground(671, 533)],
  [ground(3237, 595), ground(3327, 595), ground(3237, 595)],
  [ground(3275, 621), ground(3365, 621), ground(3275, 621)],
  // Opposing patrols approach the south crossing from opposite ends.
  [ground(378, 647), ground(562, 647)],
  [ground(822, 657), ground(638, 657)],
  // A Crosswalk visitor occasionally meets the Foundry patrol in the east.
  [ground(3590, 659), ground(3350, 659)],
  // Market shoppers and station commuters. Keep existing room IDs stable.
  [ground(205, 460), ground(120, 470)],
  [ground(235, 478), ground(173, 486)],
  [ground(505, 449), ground(413, 448)],
  [ground(555, 468), ground(450, 468)],
  // Ordered return trips. Append only, as the room uses the index as identity.
  [ground(1750, 1290), ground(1890, 1325), ground(1950, 1410), ground(2150, 1370)], // Casino host
  [ground(2110, 1325), ground(2290, 1338), ground(2480, 1375)], // Pawn runner
  [ground(1830, 1440), ground(1900, 1570), ground(2110, 1610), ground(2190, 1460)], // Roulette tout
  [ground(1985, 1360), ground(2070, 1370), ground(2270, 1325), ground(2420, 1344)], // Losing VIP
  [ground(1840, 913), ground(2130, 920), ground(2300, 935), ground(2290, 1040), ground(2290, 1200)], // North terrace guard
  [ground(220, 2010), ground(470, 2020), ground(665, 2005)], // Club bouncer
  [ground(475, 2055), ground(860, 2010), ground(1040, 2035)], // Motel guest
  [ground(950, 2060), ground(1235, 2003), ground(1410, 2110)], // Chapel witness
  [ground(3300, 1700), ground(3376, 1850), ground(3385, 1995)], // Gate attendant
  [ground(3130, 2100), ground(3150, 2200), ground(3410, 2200), ground(3480, 2090)], // Pool regular
  [ground(2740, 1955), ground(2960, 1955), ground(3145, 2010)], // West neighbour
  [ground(3450, 2190), ground(3770, 2190), ground(3940, 2160)], // Flamingo vendor
  [ground(2850, 2220), ground(3160, 2210), ground(3450, 2220), ground(3730, 2250)], // Rent collector
  [ground(1410, 632), ground(1840, 632), ground(2250, 632), ground(2680, 632)], // North courier
  [ground(1380, 2152), ground(1840, 2152), ground(2280, 2152), ground(2720, 2152)], // South courier
  [ground(715, 1198), ground(715, 1315), ground(950, 1315), ground(1400, 1315), ground(1630, 1315)], // West delivery
  [ground(2500, 1285), ground(2850, 1285), ground(3260, 1285), ground(3400, 1285), ground(3400, 1200)], // East delivery
]

export const focusHeight = 19
export const streetSpeed = 132

// Limit the field of view on both axes, including ultrawide and rotated devices.
export function streetScale(width: number, height: number) {
  return Math.max(1.95, width / 512, height / 366)
}
