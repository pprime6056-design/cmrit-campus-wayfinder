import { MAP_SPACE } from './campusGeometry.js'

/**
 * Pedestrian Navigation Graph for CMRIT Campus.
 *
 * Design rules:
 * - Walkway nodes and edges follow ONLY the blue walkable lines marked in the satellite reference.
 * - Building/facility pins connect via short perpendicular access spurs to the nearest adjacent blue path.
 * - Routes NEVER cut through buildings, across the football ground, or across unmarked terrain.
 * - Coordinates are in 1024x576 satellite image space; distances convert via MAP_SPACE.metersPerPixel.
 */

// Comfortable campus walking speed (~75 m/min = 1.25 m/s)
export const WALKING_SPEED_M_PER_MIN = 75

export const navigationNodes = {
  // Selectable Directory Locations (Origin / Destination targets — using surveyed entry doors where verified)
  'e-block': { id: 'e-block', x: 237, y: 240, label: 'E Block (Hostel)', type: 'location' },
  'd-block': { id: 'd-block', x: 251, y: 296, label: 'D Block', type: 'location' },
  'c-block': { id: 'c-block', x: 265, y: 376, label: 'C Block', type: 'location' },
  'c-block-entrance': {
    id: 'c-block-entrance',
    x: 330,
    y: 495,
    label: 'C Block Main Entrance',
    type: 'location',
  },
  'b-block': { id: 'b-block', x: 451, y: 456, label: 'B Block', type: 'location' },
  'a-block': { id: 'a-block', x: 517, y: 436, label: 'A Block', type: 'location' },
  'sitting-trees': {
    id: 'sitting-trees',
    x: 270,
    y: 234,
    label: 'Student Sitting Area & Trees',
    type: 'location',
  },
  'north-sitting-trees': {
    id: 'north-sitting-trees',
    x: 399,
    y: 178,
    label: 'Student Sitting Area & Trees (North)',
    type: 'location',
  },
  'basketball-court': {
    id: 'basketball-court',
    x: 332,
    y: 214,
    label: 'Basketball Court',
    type: 'location',
  },
  'volleyball-court': {
    id: 'volleyball-court',
    x: 416,
    y: 238,
    label: 'Volleyball Court',
    type: 'location',
  },
  canteen: { id: 'canteen', x: 334, y: 288, label: 'Canteen', type: 'location' },
  'football-ground': {
    id: 'football-ground',
    x: 390,
    y: 372,
    label: 'Football Ground',
    type: 'location',
  },
  'two-wheeler-parking': {
    id: 'two-wheeler-parking',
    x: 515,
    y: 296,
    label: 'Two-Wheeler Parking',
    type: 'location',
  },
  'four-wheeler-parking': {
    id: 'four-wheeler-parking',
    x: 655,
    y: 187,
    label: 'Four-Wheeler Parking',
    type: 'location',
  },
  'east-gate': {
    id: 'east-gate',
    x: 944,
    y: 86,
    label: 'East Campus Gate',
    type: 'location',
  },
  'back-gate': {
    id: 'back-gate',
    x: 534,
    y: 499,
    label: 'Back Gate',
    type: 'location',
  },

  // Blue Path Network Junctions (strictly matching satellite blue lines)
  'j-nw-corner': {
    id: 'j-nw-corner',
    x: 234,
    y: 204,
    label: 'Northwest Path Corner',
    type: 'junction',
  },
  'j-west-eblock': {
    id: 'j-west-eblock',
    x: 244,
    y: 238,
    label: 'West Walkway (E Block Entry & Sitting Area)',
    type: 'junction',
  },
  'j-canteen-west': {
    id: 'j-canteen-west',
    x: 256,
    y: 278,
    label: 'West Walkway & Canteen Junction',
    type: 'junction',
  },
  'j-west-dblock': {
    id: 'j-west-dblock',
    x: 261,
    y: 293,
    label: 'West Walkway (D Block Entry)',
    type: 'junction',
  },
  'j-west-cblock': {
    id: 'j-west-cblock',
    x: 287,
    y: 370,
    label: 'West Walkway (C Block Entry)',
    type: 'junction',
  },
  'j-west-football-mid': {
    id: 'j-west-football-mid',
    x: 298,
    y: 403,
    label: 'West Walkway (C Block & Football Ground)',
    type: 'junction',
  },
  'j-west-football-sw': {
    id: 'j-west-football-sw',
    x: 318,
    y: 462,
    label: 'Southwest Football Ground Corner',
    type: 'junction',
  },
  'j-c-main-end': {
    id: 'j-c-main-end',
    x: 323,
    y: 475,
    label: 'C Block Main Entrance Forecourt',
    type: 'junction',
  },

  // North & Sports Court Blue Paths
  'j-north-top': {
    id: 'j-north-top',
    x: 426,
    y: 158,
    label: 'Northeast Walkway Corner',
    type: 'junction',
  },
  'j-volley-nw': {
    id: 'j-volley-nw',
    x: 368,
    y: 200,
    label: 'Court Divider North Corner',
    type: 'junction',
  },
  'j-volley-ne': {
    id: 'j-volley-ne',
    x: 436,
    y: 180,
    label: 'Central Walkway (Volleyball North)',
    type: 'junction',
  },
  'j-canteen-mid': {
    id: 'j-canteen-mid',
    x: 326,
    y: 256,
    label: 'Canteen & Basketball Walkway',
    type: 'junction',
  },
  'j-canteen-east': {
    id: 'j-canteen-east',
    x: 380,
    y: 240,
    label: 'Canteen & Volleyball Corner',
    type: 'junction',
  },
  'j-central-volley': {
    id: 'j-central-volley',
    x: 446,
    y: 215,
    label: 'Central Walkway (Volleyball East)',
    type: 'junction',
  },

  // Central Spine & East Parking Corridor
  'j-east-hub': {
    id: 'j-east-hub',
    x: 465,
    y: 278,
    label: 'Central & 4-Wheeler Corridor Hub',
    type: 'junction',
  },
  'j-central-2w': {
    id: 'j-central-2w',
    x: 472,
    y: 300,
    label: 'Central Walkway (Two-Wheeler Parking)',
    type: 'junction',
  },
  'j-central-ablock': {
    id: 'j-central-ablock',
    x: 495,
    y: 372,
    label: 'Central Walkway (A Block Front)',
    type: 'junction',
  },
  'j-east-football-se': {
    id: 'j-east-football-se',
    x: 504,
    y: 400,
    label: 'Southeast Football Ground Corner',
    type: 'junction',
  },
  'j-ablock-entry': {
    id: 'j-ablock-entry',
    x: 515,
    y: 437,
    label: 'Circular Bridge Passage (A Block Entry)',
    type: 'junction',
  },
  'j-bblock-nw': {
    id: 'j-bblock-nw',
    x: 367.2,
    y: 445.6,
    label: 'South Walkway (C Block Entrance / B Block Passage)',
    type: 'junction',
  },
  'j-south-bblock': {
    id: 'j-south-bblock',
    x: 440,
    y: 421,
    label: 'South Football Walkway (B Block Entry)',
    type: 'junction',
  },
  'j-bblock-sw': {
    id: 'j-bblock-sw',
    x: 392,
    y: 520,
    label: 'B Block Southwest Walkway Corner',
    type: 'junction',
  },
  'j-bblock-se': {
    id: 'j-bblock-se',
    x: 497,
    y: 485,
    label: 'B Block Southeast Walkway Bend',
    type: 'junction',
  },
  'j-back-gate-turn': {
    id: 'j-back-gate-turn',
    x: 531,
    y: 488,
    label: 'Back Gate Walkway Junction',
    type: 'junction',
  },
  'j-corridor-4w': {
    id: 'j-corridor-4w',
    x: 662,
    y: 204,
    label: 'Eastern Corridor (Four-Wheeler Parking)',
    type: 'junction',
  },
  'j-east-gate': {
    id: 'j-east-gate',
    x: 962,
    y: 90,
    label: 'East Gate Approach',
    type: 'junction',
  },
}

/**
 * Bidirectional pedestrian segments.
 * isSpur: true marks short doorway/edge connectors from a blue path to an adjacent building/court.
 */
const rawEdges = [
  // --- Blue Path Spine & Loops (directly matching WALKABLE_PATHS_VISUAL) ---
  { from: 'j-nw-corner', to: 'j-north-top', label: 'North Campus Walkway' },
  { from: 'j-nw-corner', to: 'j-west-eblock', label: 'West Walkway' },
  { from: 'j-west-eblock', to: 'j-canteen-west', label: 'West Walkway' },
  { from: 'j-canteen-west', to: 'j-west-dblock', label: 'West Walkway' },
  { from: 'j-west-dblock', to: 'j-west-cblock', label: 'West Walkway' },
  { from: 'j-west-cblock', to: 'j-west-football-mid', label: 'West Walkway' },
  { from: 'j-west-football-mid', to: 'j-west-football-sw', label: 'West Walkway' },
  { from: 'j-west-football-sw', to: 'j-c-main-end', label: 'C Block Main Entrance Path' },

  { from: 'j-north-top', to: 'j-volley-ne', label: 'Central Walkway' },
  { from: 'j-volley-ne', to: 'j-central-volley', label: 'Central Walkway' },
  { from: 'j-central-volley', to: 'j-east-hub', label: 'Central Walkway' },
  { from: 'j-east-hub', to: 'j-central-2w', label: 'Central Walkway' },
  { from: 'j-central-2w', to: 'j-central-ablock', label: 'Central Walkway' },
  { from: 'j-central-ablock', to: 'j-east-football-se', label: 'Central Walkway' },

  { from: 'j-canteen-west', to: 'j-canteen-mid', label: 'Canteen Walkway' },
  { from: 'j-canteen-mid', to: 'j-canteen-east', label: 'Canteen Walkway' },
  { from: 'j-canteen-east', to: 'j-volley-nw', label: 'Court Divider Path' },
  { from: 'j-volley-nw', to: 'j-volley-ne', label: 'Volleyball North Path' },

  { from: 'j-west-football-sw', to: 'j-bblock-nw', label: 'South Football Walkway' },
  { from: 'j-bblock-nw', to: 'j-south-bblock', label: 'South Football Walkway' },
  { from: 'j-south-bblock', to: 'j-east-football-se', label: 'South Football Walkway' },

  { from: 'j-east-football-se', to: 'j-ablock-entry', label: 'Back Gate Ground Passage' },
  { from: 'j-ablock-entry', to: 'j-back-gate-turn', label: 'Back Gate Ground Passage' },
  { from: 'j-back-gate-turn', to: 'j-bblock-se', label: 'B Block South Walkway' },
  { from: 'j-bblock-se', to: 'j-bblock-sw', label: 'B Block South Walkway' },
  { from: 'j-bblock-sw', to: 'j-bblock-nw', label: 'B Block West Passage' },

  { from: 'j-east-hub', to: 'j-corridor-4w', label: 'Eastern Parking Corridor' },
  { from: 'j-corridor-4w', to: 'j-east-gate', label: 'Eastern Parking Corridor' },

  // --- Adjacent Building & Facility Entry Spurs (never crossing other buildings or turf) ---
  { from: 'e-block', to: 'j-west-eblock', label: 'E Block Entry Spur', isSpur: true },
  { from: 'd-block', to: 'j-west-dblock', label: 'D Block Entry Spur', isSpur: true },
  { from: 'c-block', to: 'j-west-cblock', label: 'C Block Entry Spur', isSpur: true },
  { from: 'c-block-entrance', to: 'j-c-main-end', label: 'C Block Main Entrance Steps', isSpur: true },
  { from: 'b-block', to: 'j-south-bblock', label: 'B Block Entry Spur', isSpur: true },
  { from: 'a-block', to: 'j-ablock-entry', label: 'A Block Entry Spur', isSpur: true },
  { from: 'sitting-trees', to: 'j-west-eblock', label: 'Sitting Area Access', isSpur: true },
  { from: 'north-sitting-trees', to: 'j-volley-ne', label: 'North Sitting Area Access', isSpur: true },
  { from: 'basketball-court', to: 'j-canteen-mid', label: 'Basketball Court Edge', isSpur: true },
  { from: 'volleyball-court', to: 'j-central-volley', label: 'Volleyball Court Edge', isSpur: true },
  { from: 'canteen', to: 'j-canteen-mid', label: 'Canteen Front Access', isSpur: true },
  // Football ground connects at its perimeter edges only (never across the field)
  { from: 'football-ground', to: 'j-west-football-mid', label: 'Football Ground West Perimeter', isSpur: true },
  { from: 'football-ground', to: 'j-south-bblock', label: 'Football Ground South Perimeter', isSpur: true },
  { from: 'two-wheeler-parking', to: 'j-central-2w', label: 'Two-Wheeler Parking Access', isSpur: true },
  { from: 'four-wheeler-parking', to: 'j-corridor-4w', label: 'Four-Wheeler Parking Bay', isSpur: true },
  { from: 'east-gate', to: 'j-east-gate', label: 'East Gate Threshold', isSpur: true },
  { from: 'back-gate', to: 'j-back-gate-turn', label: 'Back Gate Threshold', isSpur: true },
]

export const adjacencyList = {}

for (const nodeId of Object.keys(navigationNodes)) {
  adjacencyList[nodeId] = []
}

for (const edge of rawEdges) {
  const nodeA = navigationNodes[edge.from]
  const nodeB = navigationNodes[edge.to]
  if (!nodeA || !nodeB) continue

  const pixelDist = Math.hypot(nodeB.x - nodeA.x, nodeB.y - nodeA.y)
  const meters = pixelDist * MAP_SPACE.metersPerPixel

  adjacencyList[edge.from].push({
    nodeId: edge.to,
    weightPx: pixelDist,
    meters,
    label: edge.label,
    isSpur: Boolean(edge.isSpur),
  })

  adjacencyList[edge.to].push({
    nodeId: edge.from,
    weightPx: pixelDist,
    meters,
    label: edge.label,
    isSpur: Boolean(edge.isSpur),
  })
}
