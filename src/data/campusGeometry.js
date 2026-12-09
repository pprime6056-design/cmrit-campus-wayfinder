/**
 * CMR Institute of Technology (CMRIT) — Campus Geometry
 *
 * Coordinate space: 1024 x 576 matching the annotated Google Maps satellite reference.
 * - Red boundary polygon and blue walkable path lines are derived from the satellite image
 *   and refined per user layout corrections.
 * - Building footprints and E Block context combine the satellite image with the architectural site plan.
 *
 * Graphic scale bar in the satellite image: 48 px = 20 m -> 0.4167 m/px (approximate).
 */

export const MAP_SPACE = {
  width: 1024,
  height: 576,
  // Frame around the red campus boundary for "Fit Campus"
  fitBounds: {
    x: 132,
    y: 34,
    width: 856,
    height: 550,
  },
  // Derived from the 20 m Google Maps scale bar in the satellite reference (48 px = 20 m)
  scaleBarPx: 48,
  scaleBarMeters: 20,
  metersPerPixel: 20 / 48,
  scaleNote: 'Approximate scale derived from the 20 m scale bar in the satellite reference.',
  northNote:
    'North is straight up per the Google Maps satellite view. Note: the architectural site plan sheet is rotated ~15° relative to satellite North.',
}

/**
 * Red campus boundary polygon (west border shifted clear of E, D, C, and C Main Entrance buildings).
 */
export const CAMPUS_BOUNDARY = [
  [150, 212], // NW corner (outside E Block)
  [924, 51],  // NE corner (north side of East Campus Gate)
  [972, 97],  // East corner (south side of East Campus Gate)
  [542, 263], // Inner elbow (parallel to east corridor walkway)
  [607, 460], // SE corner (south-east of extended A Block)
  [559, 469], // South-east indent
  [534, 499], // Southernmost arc at Back Gate
  [497, 493], // Notch east of B Block
  [262, 566], // SW corner (outside aligned C Block Main Entrance)
]

/**
 * Surrounding context roads shown strictly for spatial orientation outside the red boundary.
 */
export const CONTEXT_ROADS = [
  {
    id: 'north-road',
    label: 'North Approach Road (9.00m on site plan)',
    points: [
      [135, 198],
      [930, 32],
    ],
  },
  {
    id: 'east-main-road',
    label: 'East Main Road',
    points: [
      [932, 20],
      [996, 145],
    ],
  },
  {
    id: 'south-cross-road',
    label: 'South Access Lane',
    points: [
      [254, 582],
      [536, 502],
    ],
  },
]

/**
 * Academic and campus building footprints.
 * Coordinates are [x, y] vertices in 1024x576 satellite space.
 */
export const BUILDINGS = [
  {
    id: 'e-block',
    locationId: 'e-block',
    name: 'E Block (Hostel)',
    kind: 'facility',
    points: [
      [166, 218],
      [216, 204],
      [232, 258],
      [182, 272],
    ],
    uncertain: false,
  },
  {
    id: 'd-block',
    locationId: 'd-block',
    name: 'D Block',
    kind: 'academic',
    points: [
      [186, 284],
      [238, 268],
      [260, 340],
      [208, 356],
    ],
    uncertain: false,
  },
  {
    id: 'c-block',
    locationId: 'c-block',
    name: 'C Block',
    kind: 'academic',
    points: [
      [212, 366],
      [266, 348],
      [302, 456],
      [248, 474],
    ],
    uncertain: false,
  },
  {
    id: 'c-block-entrance',
    locationId: 'c-block-entrance',
    name: 'C Block Main Entrance',
    kind: 'academic',
    points: [
      [251, 483],
      [305, 465],
      [308, 474],
      [362, 456],
      [381, 513],
      [273, 549],
    ],
    uncertain: false,
  },
  {
    id: 'b-block',
    locationId: 'b-block',
    name: 'B Block',
    kind: 'academic',
    points: [
      [379, 451],
      [463, 423],
      [482, 480],
      [398, 508],
    ],
    uncertain: false,
  },
  {
    id: 'a-block',
    locationId: 'a-block',
    name: 'A Block',
    kind: 'academic',
    points: [
      [497, 342],
      [553, 324],
      [596, 455],
      [542, 473],
    ],
    uncertain: false,
  },
  {
    id: 'canteen',
    locationId: 'canteen',
    name: 'Canteen',
    kind: 'food',
    points: [
      [264, 282],
      [386, 244],
      [402, 296],
      [280, 334],
    ],
    uncertain: false,
  },
]

/**
 * Elevated mid-air architectural structure (2nd, 3rd, and 4th floors) between A Block and B Block.
 * Rendered purely as map geometry with no label or directory entry.
 */
export const ELEVATED_STRUCTURES = [
  {
    id: 'elevated-bridge-circle',
    cx: 504,
    cy: 456,
    r: 36,
  },
]

/**
 * Walkway connectors between western academic blocks shown on the site plan.
 */
export const BUILDING_CONNECTORS = [
  { id: 'conn-e-d', points: [[202, 266], [214, 262], [218, 274], [206, 278]] },
  { id: 'conn-d-c', points: [[228, 350], [240, 346], [244, 356], [232, 360]] },
  { id: 'conn-c-main', points: [[269, 467], [281, 463], [284, 472], [272, 476]] },
]

/**
 * Open courts, green spaces, football field, and parking zones.
 */
export const CAMPUS_ZONES = [
  {
    id: 'sitting-trees',
    locationId: 'sitting-trees',
    kind: 'green',
    points: [
      [240, 206],
      [282, 196],
      [301, 258],
      [260, 270],
    ],
  },
  {
    id: 'north-sitting-trees',
    locationId: 'north-sitting-trees',
    kind: 'green',
    points: [
      [369, 175],
      [423, 161],
      [430, 180],
      [373, 197],
    ],
  },
  {
    id: 'basketball-court',
    locationId: 'basketball-court',
    kind: 'court',
    points: [
      [288, 194],
      [362, 176],
      [378, 234],
      [306, 256],
    ],
  },
  {
    id: 'volleyball-court',
    locationId: 'volleyball-court',
    kind: 'court',
    points: [
      [375, 202],
      [432, 184],
      [461, 276],
      [404, 294],
    ],
  },
  {
    id: 'football-ground',
    locationId: 'football-ground',
    kind: 'turf',
    points: [
      [282, 338],
      [458, 282],
      [494, 395],
      [318, 451],
    ],
  },
  {
    id: 'two-wheeler-parking',
    locationId: 'two-wheeler-parking',
    kind: 'parking',
    points: [
      [478, 278],
      [535, 260],
      [552, 314],
      [495, 332],
    ],
  },
  {
    id: 'four-wheeler-parking',
    locationId: 'four-wheeler-parking',
    kind: 'parking',
    points: [
      [517, 229],
      [786, 127],
      [793, 145],
      [524, 247],
    ],
  },
]

/**
 * Tree clusters visible in the satellite reference.
 */
export const TREES = [
  { cx: 254, cy: 214, r: 7 },
  { cx: 270, cy: 208, r: 6 },
  { cx: 262, cy: 230, r: 7.5 },
  { cx: 278, cy: 226, r: 6 },
  { cx: 268, cy: 252, r: 7 },
  { cx: 284, cy: 248, r: 6 },
  { cx: 384, cy: 183, r: 4.8 },
  { cx: 400, cy: 177, r: 5.2 },
  { cx: 416, cy: 172, r: 4.8 },
  { cx: 298, cy: 360, r: 5.5 },
  { cx: 306, cy: 392, r: 6 },
  { cx: 316, cy: 422, r: 5.5 },
  { cx: 468, cy: 324, r: 5.5 },
  { cx: 480, cy: 356, r: 6 },
  { cx: 612, cy: 138, r: 6 },
  { cx: 685, cy: 120, r: 6.5 },
  { cx: 758, cy: 102, r: 6 },
  { cx: 832, cy: 84, r: 6.5 },
  { cx: 888, cy: 70, r: 6 },
]

/**
 * Visible blue walkable path segments traced directly from the satellite reference.
 */
export const WALKABLE_PATHS_VISUAL = [
  { id: 'vp-north', points: [[234, 204], [426, 158]] },
  { id: 'vp-west-spine', points: [[234, 204], [256, 278], [318, 462], [323, 475]] },
  { id: 'vp-central-spine', points: [[426, 158], [436, 180], [465, 278], [504, 400]] },
  { id: 'vp-canteen', points: [[256, 278], [380, 240]] },
  { id: 'vp-volleyball', points: [[380, 240], [368, 200], [436, 180]] },
  { id: 'vp-south-loop', points: [[318, 462], [504, 400]] },
  { id: 'vp-east-corridor', points: [[465, 278], [962, 90]] },
  { id: 'vp-backgate-spine', points: [[504, 400], [531, 488], [534, 499]] },
  { id: 'vp-bblock-south', points: [[531, 488], [497, 485], [392, 520]] },
  { id: 'vp-bblock-west', points: [[367.2, 445.6], [392, 520]] },
]

/**
 * Items requiring field confirmation before treating as authoritative survey data.
 */
export const UNCERTAIN_ITEMS = [
  {
    id: 'u-east-gate',
    title: 'East Campus Gate & North 9.00m Road',
    detail:
      'The northeast approach corridor connects to the main eastern road (with a transit stop icon on the satellite image and "APPROACH ROAD" on the site plan). Official gate name and whether the north 9.00m road has a pedestrian gate need confirmation.',
  },
  {
    id: 'u-doorways',
    title: 'Remaining interior directories & non-block edge access',
    detail:
      'Surveyed GPS entrance coordinates are mapped for A–E Blocks and C Block Main Entrance. C Block floor directories, D Block upper floors, and edge access points for sports courts/parking await final confirmation.',
  },
  {
    id: 'u-scale-gps',
    title: 'Map scale & GPS georeferencing',
    detail:
      'Distances are estimated from the 20 m graphic scale bar in the satellite image (~0.417 m/px). Live GPS uses 3 user-measured Ground Control Points (East Gate, C Block Main Entrance Forecourt, and Northwest Walkway Corner) for 2D affine projection, cross-checked within < 0.55 px (~0.23 m) against the 6 surveyed block entry coordinates.',
  },
]
