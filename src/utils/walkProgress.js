import { MAP_SPACE } from '../data/campusGeometry.js'
import { WALKING_SPEED_M_PER_MIN } from '../data/navigationGraph.js'

function pointToSegmentInfo(px, py, ax, ay, bx, by) {
  const vx = bx - ax
  const vy = by - ay
  const lenSq = vx * vx + vy * vy
  if (lenSq < 1e-6) {
    return { dist: Math.hypot(px - ax, py - ay), t: 0, projX: ax, projY: ay }
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq))
  const projX = ax + t * vx
  const projY = ay + t * vy
  return {
    dist: Math.hypot(px - projX, py - projY),
    t,
    projX,
    projY,
  }
}

/**
 * Matches a calibrated map position to the closest step along an active route
 * and computes remaining distance to the next turn and final destination.
 */
export function computeWalkProgress(route, mapPoint) {
  if (!route?.success || route.sameLocation || !route.steps?.length || !mapPoint) {
    return null
  }

  let bestStepIdx = 0
  let bestDistPx = Infinity
  let bestRemainingStepMeters = route.steps[0].meters

  for (let sIdx = 0; sIdx < route.steps.length; sIdx++) {
    const step = route.steps[sIdx]
    const pts = step.segmentPoints || [step.fromPoint, step.toPoint]

    // Measure distance from mapPoint to each polyline sub-segment of this step
    const subLengths = []
    let totalSubPx = 0
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])
      subLengths.push(len)
      totalSubPx += len
    }

    let walkedPx = 0
    for (let i = 0; i < pts.length - 1; i++) {
      const info = pointToSegmentInfo(
        mapPoint.x,
        mapPoint.y,
        pts[i][0],
        pts[i][1],
        pts[i + 1][0],
        pts[i + 1][1],
      )
      if (info.dist < bestDistPx) {
        bestDistPx = info.dist
        bestStepIdx = sIdx
        const remainingPxInStep = Math.max(0, totalSubPx - (walkedPx + info.t * subLengths[i]))
        bestRemainingStepMeters = Math.max(1, Math.round(remainingPxInStep * MAP_SPACE.metersPerPixel))
      }
      walkedPx += subLengths[i]
    }
  }

  // Advance automatically to next step when within ~7 m of the current step's end (if not last step)
  if (bestStepIdx < route.steps.length - 1 && bestRemainingStepMeters <= 7) {
    bestStepIdx += 1
    bestRemainingStepMeters = route.steps[bestStepIdx].meters
  }

  let remainingTotalMeters = bestRemainingStepMeters
  for (let i = bestStepIdx + 1; i < route.steps.length; i++) {
    remainingTotalMeters += route.steps[i].meters
  }

  const offRouteMeters = Math.round(bestDistPx * MAP_SPACE.metersPerPixel)
  const remainingMinutes = Math.max(1, Math.round(remainingTotalMeters / WALKING_SPEED_M_PER_MIN))
  const arrived =
    bestStepIdx === route.steps.length - 1 &&
    Math.hypot(
      mapPoint.x - route.steps[route.steps.length - 1].toPoint[0],
      mapPoint.y - route.steps[route.steps.length - 1].toPoint[1],
    ) *
      MAP_SPACE.metersPerPixel <=
      12

  return {
    stepIndex: bestStepIdx,
    metersToNextTurn: bestRemainingStepMeters,
    remainingMeters: remainingTotalMeters,
    remainingMinutes,
    offRouteMeters,
    isOffRoute: offRouteMeters > 30,
    arrived,
  }
}
