import { MAP_SPACE } from '../data/campusGeometry.js'
import { locations } from '../data/locations.js'
import { adjacencyList, navigationNodes } from '../data/navigationGraph.js'
import { isInsideCampusBoundary } from './geoTransform.js'

export const MEET_PIN_ID = '__meet_pin__'

function relativeSide(dx, dy) {
  // Screen y increases southward -> North is negative dy
  const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360
  const sides = ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest']
  return sides[Math.round(deg / 45) % 8]
}

/**
 * Generates a human-friendly campus spot label from the nearest mapped landmark.
 */
export function suggestMeetPinLabel(x, y) {
  let nearest = null
  let minMeters = Infinity
  for (const loc of locations) {
    const meters = Math.hypot(x - loc.x, y - loc.y) * MAP_SPACE.metersPerPixel
    if (meters < minMeters) {
      minMeters = meters
      nearest = loc
    }
  }
  if (!nearest) return 'Campus Meet-Up Spot'
  if (minMeters < 14) return `At ${nearest.name}`
  const side = relativeSide(x - nearest.x, y - nearest.y)
  if (minMeters < 55) return `${side} side of ${nearest.name}`
  return `Near ${nearest.name}`
}

/**
 * Finds the nearest blue-path junction (non-location node) for routing to a dropped pin.
 */
export function findNearestWalkwayJunction(x, y) {
  let best = null
  let bestPx = Infinity
  for (const node of Object.values(navigationNodes)) {
    if (node.type !== 'junction') continue
    const d = Math.hypot(node.x - x, node.y - y)
    if (d < bestPx) {
      bestPx = d
      best = node
    }
  }
  if (!best) return null
  return {
    node: best,
    distanceMeters: Math.max(1, Math.round(bestPx * MAP_SPACE.metersPerPixel)),
    distancePx: bestPx,
  }
}

/**
 * Clones the walkway graph with an ephemeral Meet-Up Pin endpoint attached only to its nearest junction.
 */
export function buildMeetPinGraph(meetPin) {
  if (!meetPin) return null
  const nearest = findNearestWalkwayJunction(meetPin.x, meetPin.y)
  if (!nearest) return null

  const nodes = {
    ...navigationNodes,
    [MEET_PIN_ID]: {
      id: MEET_PIN_ID,
      x: meetPin.x,
      y: meetPin.y,
      label: meetPin.label || 'Meet-Up Pin',
      type: 'location',
    },
  }

  const adj = {}
  for (const [k, list] of Object.entries(adjacencyList)) {
    adj[k] = [...list]
  }

  const meters = nearest.distancePx * MAP_SPACE.metersPerPixel
  const spurLabel = `Approach near ${nearest.node.label}`

  adj[MEET_PIN_ID] = [
    {
      nodeId: nearest.node.id,
      weightPx: nearest.distancePx,
      meters,
      label: spurLabel,
      isSpur: true,
    },
  ]

  adj[nearest.node.id].push({
    nodeId: MEET_PIN_ID,
    weightPx: nearest.distancePx,
    meters,
    label: spurLabel,
    isSpur: true,
  })

  return { nodes, adj, nearest }
}

/**
 * Parses ?pin=x,y&label=... from URL search params.
 */
export function parseMeetPinFromSearch(searchStr) {
  if (!searchStr) return null
  const params = new URLSearchParams(searchStr)
  const raw = params.get('pin')?.trim()
  if (!raw) return null
  const parts = raw.split(',').map((s) => Number(s.trim()))
  if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) {
    return null
  }
  const [x, y] = parts
  if (!isInsideCampusBoundary(x, y)) return null
  const rawLabel = params.get('label')?.trim()
  const label = rawLabel ? rawLabel.slice(0, 80) : suggestMeetPinLabel(x, y)
  return { x: Math.round(x), y: Math.round(y), label }
}

export function buildMeetPinUrl(meetPin, baseOrigin) {
  const params = new URLSearchParams()
  params.set('pin', `${Math.round(meetPin.x)},${Math.round(meetPin.y)}`)
  if (meetPin.label?.trim()) {
    params.set('label', meetPin.label.trim())
  }
  const query = `?${params.toString()}`
  if (!baseOrigin) return query
  try {
    const clean = baseOrigin.trim().replace(/\/+$/, '')
    const url = new URL(clean)
    url.search = query
    url.hash = ''
    return url.toString()
  } catch {
    return query
  }
}
