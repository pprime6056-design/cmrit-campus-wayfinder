import { categoryLabel } from './categories.js'

/**
 * Searchable CMRIT campus directory derived strictly from the two reference images.
 * Every coordinate lives in 1024x576 satellite image space.
 * priority: 1 = visible at overview zoom, 2 = revealed at closer zoom (>= 1.35x)
 */
export const locations = [
  {
    id: 'a-block',
    name: 'A Block',
    shortLabel: 'A Block',
    category: 'academic',
    x: 546,
    y: 396,
    entryCoords: { lat: 12.966117272379316, lng: 77.71228000798791 },
    summary: 'MBA and MCA Postgraduate (PG) academic block on the eastern side of campus.',
    keywords: ['a block', 'academic', 'mba', 'mca', 'pg', 'postgraduate', 'east block'],
    priority: 1,
    uncertainNote: null,
  },
  {
    id: 'b-block',
    name: 'B Block',
    shortLabel: 'B Block',
    category: 'academic',
    x: 436,
    y: 476,
    entryCoords: { lat: 12.966036897382569, lng: 77.71202892511613 },
    summary: 'Administrative offices & Principal Office (Ground), 1st-year Basic Science & Humanities (1F–4F), UG labs, and access to the 2nd–4th floor Circular Bridge (Library & Dwani Auditorium).',
    keywords: ['b block', 'academic', 'south block', 'principal', 'reception', 'admin', 'library', 'dwani', 'dhwani', 'auditorium', 'basic science', 'humanities', 'chemistry', 'physics', 'caed', 'math'],
    priority: 1,
    uncertainNote: null,
  },
  {
    id: 'c-block',
    name: 'C Block',
    shortLabel: 'C Block',
    category: 'academic',
    x: 256,
    y: 414,
    entryCoords: { lat: 12.966325483131643, lng: 77.71128552823201 },
    summary: 'Western academic wing running along the main west campus walkway beside the football ground.',
    keywords: ['c block', 'academic', 'west wing'],
    priority: 1,
    uncertainNote: null,
  },
  {
    id: 'c-block-entrance',
    name: 'C Block Main Entrance',
    shortLabel: 'C Block Entrance',
    category: 'academic',
    x: 320,
    y: 514,
    entryCoords: { lat: 12.965877919879619, lng: 77.71156667188647 },
    summary: 'Main entry wing to C Block at the southern end of the west walkway (building entry, not an outer campus gate).',
    keywords: ['c block main entrance', 'c block', 'main entry', 'c block entry', 'academic', 'foyer'],
    priority: 1,
    uncertainNote: null,
  },
  {
    id: 'd-block',
    name: 'D Block',
    shortLabel: 'D Block',
    category: 'academic',
    x: 224,
    y: 314,
    entryCoords: { lat: 12.966631762012474, lng: 77.71120970265832 },
    summary: 'Academic & innovation block across from the Canteen housing the Incubation Centre and Maker Space (Ground) and Seminar Hall with DSA, JAVA, and EDA Labs (1st Floor).',
    keywords: ['d block', 'academic', 'west wing', 'incubation', 'maker space', 'makerspace', 'seminar hall', 'dsa', 'java', 'eda', 'lab'],
    priority: 1,
    uncertainNote: null,
  },
  {
    id: 'e-block',
    name: 'E Block (Hostel)',
    shortLabel: 'E Block (Hostel)',
    category: 'facilities',
    x: 200,
    y: 238,
    entryCoords: { lat: 12.966842672923823, lng: 77.7111404700503 },
    summary: 'Campus student hostel building at the northwest corner of campus.',
    keywords: ['e block', 'hostel', 'residence', 'dorm', 'dormitory', 'accommodation', 'north west', 'nw'],
    priority: 1,
    uncertainNote: null,
  },
  {
    id: 'football-ground',
    name: 'Football Ground',
    shortLabel: 'Football Ground',
    category: 'sports',
    x: 390,
    y: 372,
    summary: 'Central open turf field encircled by walkable campus paths on the west, south, and east.',
    keywords: ['football', 'cricket', 'ground', 'field', 'turf', 'sports'],
    priority: 1,
    uncertainNote: 'Labeled "foot ball ground" by user and "CMRIT Cricket Ground" on Google Maps.',
  },
  {
    id: 'basketball-court',
    name: 'Basketball Court',
    shortLabel: 'Basketball Court',
    category: 'sports',
    x: 332,
    y: 214,
    summary: 'Outdoor basketball court positioned north of the canteen and west of the volleyball court.',
    keywords: ['basketball', 'court', 'sports', 'games'],
    priority: 1,
    uncertainNote: null,
  },
  {
    id: 'volleyball-court',
    name: 'Volleyball Court',
    shortLabel: 'Volleyball Court',
    category: 'sports',
    x: 416,
    y: 238,
    summary: 'Outdoor volleyball court tucked northeast of the canteen along the central walkway.',
    keywords: ['volleyball', 'court', 'sports', 'games'],
    priority: 1,
    uncertainNote: null,
  },
  {
    id: 'canteen',
    name: 'Canteen',
    shortLabel: 'Canteen',
    category: 'food',
    x: 334,
    y: 288,
    summary: 'Campus dining and refreshment building between the basketball court and football ground.',
    keywords: ['canteen', 'food', 'cafeteria', 'snacks', 'lunch', 'dining'],
    priority: 1,
    uncertainNote: null,
  },
  {
    id: 'sitting-trees',
    name: 'Student Sitting Area & Trees',
    shortLabel: 'Sitting & Trees',
    category: 'facilities',
    x: 270,
    y: 234,
    summary: 'Shaded green pocket with trees and student seating west of the basketball court.',
    keywords: ['trees', 'student sitting area', 'seating', 'bench', 'shade', 'green', 'park'],
    priority: 2,
    uncertainNote: null,
  },
  {
    id: 'north-sitting-trees',
    name: 'Student Sitting Area & Trees (North)',
    shortLabel: 'North Sitting & Trees',
    category: 'facilities',
    x: 399,
    y: 178,
    summary: 'Shaded green pocket with trees and student seating directly north of the volleyball court.',
    keywords: ['trees', 'student sitting area', 'seating', 'volleyball', 'shade', 'green', 'north'],
    priority: 2,
    uncertainNote: null,
  },
  {
    id: 'two-wheeler-parking',
    name: 'Two-Wheeler Parking',
    shortLabel: '2W Parking',
    category: 'parking',
    x: 515,
    y: 296,
    summary: 'Designated two-wheeler parking lot north of A Block and east of the central walkway.',
    keywords: ['two wheeler', '2 wheeler', '2w', 'bike', 'scooter', 'parking'],
    priority: 1,
    uncertainNote: null,
  },
  {
    id: 'four-wheeler-parking',
    name: 'Four-Wheeler Parking',
    shortLabel: '4W Parking',
    category: 'parking',
    x: 655,
    y: 187,
    summary: 'Parking bay strip stretching parallel to the eastern entrance walkway.',
    keywords: ['four wheeler', '4 wheeler', '4w', 'car', 'parking'],
    priority: 1,
    uncertainNote: null,
  },
  {
    id: 'east-gate',
    name: 'East Campus Gate (Approach Road)',
    shortLabel: 'East Gate',
    category: 'entrances',
    x: 944,
    y: 86,
    summary: 'Northeast campus entrance where the eastern parking corridor meets the main road.',
    keywords: ['east gate', 'gate', 'entrance', 'approach road', 'main road', 'bus stop'],
    priority: 1,
    uncertainNote: 'Visible on both references where the approach corridor meets the main road; confirm official gate name.',
  },
  {
    id: 'back-gate',
    name: 'Back Gate',
    shortLabel: 'Back Gate',
    category: 'entrances',
    x: 534,
    y: 499,
    summary: 'Southern campus back gate along the perimeter below A Block and the elevated upper-floor structure between B Block and A Block.',
    keywords: ['back gate', 'south gate', 'gate', 'entrance', 'exit'],
    priority: 1,
    uncertainNote: null,
  },
]

export function getLocationById(id) {
  return locations.find((loc) => loc.id === id) ?? null
}

export function filterLocations(categoryId, query) {
  const needle = query.trim().toLowerCase()

  return locations.filter((location) => {
    const categoryMatches = categoryId === 'all' || location.category === categoryId
    if (!categoryMatches) return false
    if (!needle) return true

    const haystack = [
      location.name,
      location.shortLabel,
      location.summary,
      location.category,
      categoryLabel(location.category),
      ...location.keywords,
    ]
      .join(' ')
      .toLowerCase()

    return haystack.includes(needle)
  })
}
