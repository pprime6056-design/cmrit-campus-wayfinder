import { CAMPUS_BOUNDARY, MAP_SPACE } from '../data/campusGeometry.js'
import { GEO_CALIBRATION } from '../data/geoCalibration.js'

/**
 * Returns valid surveyed Ground Control Points from calibration config.
 */
export function getValidControlPoints(calibration = GEO_CALIBRATION) {
  if (!Array.isArray(calibration?.controlPoints)) return []
  return calibration.controlPoints.filter(
    (p) =>
      typeof p?.lat === 'number' &&
      typeof p?.lng === 'number' &&
      Number.isFinite(p.lat) &&
      Number.isFinite(p.lng) &&
      Number.isFinite(p?.mapX) &&
      Number.isFinite(p?.mapY),
  )
}

/**
 * Solves a 2D affine transform from WGS84 (lat, lng) to 1024x576 campus map (x, y)
 * using least-squares on >= 3 non-collinear Ground Control Points.
 * Returns null if calibration is incomplete (< 3 valid non-collinear points).
 */
export function buildAffineTransform(calibration = GEO_CALIBRATION) {
  const pts = getValidControlPoints(calibration)
  if (pts.length < 3) return null

  // Center coordinates for numerical stability
  const meanLat = pts.reduce((acc, p) => acc + p.lat, 0) / pts.length
  const meanLng = pts.reduce((acc, p) => acc + p.lng, 0) / pts.length

  // Solve 3x3 normal equations [dlng, dlat, 1] -> mapX and mapY
  let sxx = 0
  let sxy = 0
  let sx1 = 0
  let syy = 0
  let sy1 = 0
  let s11 = pts.length
  let rx = 0
  let ry = 0
  let r1 = 0
  let qx = 0
  let qy = 0
  let q1 = 0

  for (const p of pts) {
    const u = p.lng - meanLng
    const v = p.lat - meanLat
    sxx += u * u
    sxy += u * v
    sx1 += u
    syy += v * v
    sy1 += v
    rx += u * p.mapX
    ry += v * p.mapX
    r1 += p.mapX
    qx += u * p.mapY
    qy += v * p.mapY
    q1 += p.mapY
  }

  const m = [
    [sxx, sxy, sx1],
    [sxy, syy, sy1],
    [sx1, sy1, s11],
  ]

  const det =
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])

  if (Math.abs(det) < 1e-12) return null

  function solve3(rhs) {
    const d0 =
      rhs[0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (rhs[1] * m[2][2] - m[1][2] * rhs[2]) +
      m[0][2] * (rhs[1] * m[2][1] - m[1][1] * rhs[2])
    const d1 =
      m[0][0] * (rhs[1] * m[2][2] - m[1][2] * rhs[2]) -
      rhs[0] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * rhs[2] - rhs[1] * m[2][0])
    const d2 =
      m[0][0] * (m[1][1] * rhs[2] - rhs[1] * m[2][1]) -
      m[0][1] * (m[1][0] * rhs[2] - rhs[1] * m[2][0]) +
      rhs[0] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
    return [d0 / det, d1 / det, d2 / det]
  }

  const [ax, bx, cx] = solve3([rx, ry, r1])
  const [ay, by, cy] = solve3([qx, qy, q1])

  return (lat, lng) => {
    const u = lng - meanLng
    const v = lat - meanLat
    return {
      x: ax * u + bx * v + cx,
      y: ay * u + by * v + cy,
    }
  }
}

/**
 * Ray-casting point-in-polygon check against the mapped red campus boundary.
 */
export function isInsideCampusBoundary(x, y, polygon = CAMPUS_BOUNDARY) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi
    if (intersect) inside = !inside
  }
  return inside
}

/**
 * Finds the nearest walkway junction on the blue path network when calibrated & inside campus.
 */
export function findNearestWalkwayNode(x, y, nodes, maxMeters = GEO_CALIBRATION.maxNetworkSnapMeters) {
  let best = null
  let bestMeters = Infinity
  for (const node of Object.values(nodes)) {
    if (node.type !== 'junction') continue
    const meters = Math.hypot(node.x - x, node.y - y) * MAP_SPACE.metersPerPixel
    if (meters < bestMeters) {
      bestMeters = meters
      best = node
    }
  }
  if (!best || bestMeters > maxMeters) return null
  return { node: best, distanceMeters: Math.round(bestMeters) }
}
