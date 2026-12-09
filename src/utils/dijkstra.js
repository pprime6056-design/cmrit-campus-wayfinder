import {
  WALKING_SPEED_M_PER_MIN,
  adjacencyList,
  navigationNodes,
} from '../data/navigationGraph.js'

function compassDirection(fromNode, toNode) {
  const dx = toNode.x - fromNode.x
  const dy = toNode.y - fromNode.y
  // Screen y increases southward, so North is -y -> atan2(dx, -dy)
  const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360
  const dirs = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']
  return dirs[Math.round(deg / 45) % 8]
}

function turnInstruction(prevVec, nextVec) {
  const cross = prevVec.x * nextVec.y - prevVec.y * nextVec.x
  const dot = prevVec.x * nextVec.x + prevVec.y * nextVec.y
  const angle = (Math.atan2(cross, dot) * 180) / Math.PI
  if (Math.abs(angle) < 22) return 'Continue straight'
  if (angle >= 22 && angle < 135) return 'Turn right'
  if (angle <= -22 && angle > -135) return 'Turn left'
  return 'Turn back'
}

/**
 * Finds the shortest pedestrian path strictly along the mapped blue walking paths.
 * Never routes through intermediate buildings or across the football ground.
 */
export function findShortestPath(startId, endId, customGraph = null) {
  const nodes = customGraph?.nodes ?? navigationNodes
  const adj = customGraph?.adj ?? adjacencyList

  if (!startId || !endId) {
    return {
      success: false,
      error: 'Choose both a starting point and a destination to view walking directions.',
    }
  }

  const startNode = nodes[startId]
  const endNode = nodes[endId]

  if (!startNode || !endNode) {
    return {
      success: false,
      unreachable: true,
      error: 'One of the selected places is not connected to the mapped blue walking paths.',
    }
  }

  if (startId === endId) {
    return {
      success: true,
      sameLocation: true,
      totalMeters: 0,
      estimatedMinutes: 0,
      timeText: '0 min',
      startLocation: startNode,
      endLocation: endNode,
      pathNodes: [startNode],
      points: [[startNode.x, startNode.y]],
      steps: [
        {
          stepNumber: 1,
          instruction: `You are already at ${startNode.label}.`,
          meters: 0,
          label: 'Arrived',
        },
      ],
      summary: {
        distanceText: '0 m',
        timeText: '0 min',
        stepCount: 1,
      },
    }
  }

  // Dijkstra's algorithm — forbids passing through intermediate 'location' nodes
  const distances = {}
  const previous = {}
  const visited = new Set()
  const allNodeIds = Object.keys(nodes)

  for (const id of allNodeIds) {
    distances[id] = Infinity
    previous[id] = null
  }
  distances[startId] = 0

  while (visited.size < allNodeIds.length) {
    let current = null
    let smallestDist = Infinity

    for (const id of allNodeIds) {
      if (!visited.has(id) && distances[id] < smallestDist) {
        smallestDist = distances[id]
        current = id
      }
    }

    if (current === null || smallestDist === Infinity) break
    if (current === endId) break

    visited.add(current)

    for (const neighbor of adj[current] || []) {
      if (visited.has(neighbor.nodeId)) continue
      const targetNode = nodes[neighbor.nodeId]
      // Never route *through* another building/facility pin as a shortcut
      if (targetNode?.type === 'location' && neighbor.nodeId !== endId) continue

      const alt = distances[current] + neighbor.meters
      if (alt < distances[neighbor.nodeId]) {
        distances[neighbor.nodeId] = alt
        previous[neighbor.nodeId] = {
          from: current,
          meters: neighbor.meters,
          label: neighbor.label,
          isSpur: neighbor.isSpur,
        }
      }
    }
  }

  if (distances[endId] === Infinity || previous[endId] === null) {
    return {
      success: false,
      unreachable: true,
      error: `Directions are unavailable: "${startNode.label}" and "${endNode.label}" are not connected on the mapped blue walkway network.`,
    }
  }

  const pathNodeIds = []
  const pathEdges = []
  let curr = endId

  while (curr !== startId) {
    pathNodeIds.unshift(curr)
    const prevEntry = previous[curr]
    if (!prevEntry) break
    pathEdges.unshift(prevEntry)
    curr = prevEntry.from
  }
  pathNodeIds.unshift(startId)

  const pathNodes = pathNodeIds.map((id) => nodes[id])
  const points = pathNodes.map((n) => [n.x, n.y])

  // Coalesce consecutive edges sharing the same walkway name into clean human steps
  const mergedSegments = []
  for (let i = 0; i < pathEdges.length; i++) {
    const edge = pathEdges[i]
    const fromN = pathNodes[i]
    const toN = pathNodes[i + 1]
    const last = mergedSegments[mergedSegments.length - 1]

    if (last && !edge.isSpur && !last.isSpur && last.label === edge.label) {
      last.meters += edge.meters
      last.toNode = toN
      last.segmentPoints.push([toN.x, toN.y])
    } else {
      mergedSegments.push({
        fromNode: fromN,
        toNode: toN,
        meters: edge.meters,
        label: edge.label,
        isSpur: Boolean(edge.isSpur),
        segmentPoints: [
          [fromN.x, fromN.y],
          [toN.x, toN.y],
        ],
      })
    }
  }

  const steps = mergedSegments.map((seg, idx) => {
    const roundedMeters = Math.max(1, Math.round(seg.meters))
    const dir = compassDirection(seg.fromNode, seg.toNode)
    let instruction
    let turnType = 'straight'

    if (idx === 0 && seg.isSpur) {
      instruction = `Exit ${seg.fromNode.label} onto the ${seg.toNode.label}`
      turnType = 'start'
    } else if (idx === mergedSegments.length - 1 && seg.isSpur) {
      instruction = `Arrive at ${seg.toNode.label} (${seg.label})`
      turnType = 'arrive'
    } else if (idx === 0 || (idx === 1 && mergedSegments[0].isSpur)) {
      instruction = `Head ${dir} along ${seg.label} toward ${seg.toNode.label}`
      turnType = 'straight'
    } else {
      const prevSeg = mergedSegments[idx - 1]
      const prevVec = {
        x: prevSeg.toNode.x - prevSeg.fromNode.x,
        y: prevSeg.toNode.y - prevSeg.fromNode.y,
      }
      const nextVec = {
        x: seg.toNode.x - seg.fromNode.x,
        y: seg.toNode.y - seg.fromNode.y,
      }
      const turn = turnInstruction(prevVec, nextVec)
      if (turn === 'Turn left') turnType = 'left'
      else if (turn === 'Turn right') turnType = 'right'
      else if (turn === 'Turn back') turnType = 'uturn'

      if (idx === mergedSegments.length - 1) {
        instruction = `${turn} onto ${seg.label} to reach ${seg.toNode.label}`
        turnType = 'arrive'
      } else {
        instruction = `${turn} (${dir}) onto ${seg.label} toward ${seg.toNode.label}`
      }
    }

    return {
      stepNumber: idx + 1,
      instruction,
      meters: roundedMeters,
      label: seg.label,
      turnType,
      fromPoint: [seg.fromNode.x, seg.fromNode.y],
      toPoint: [seg.toNode.x, seg.toNode.y],
      segmentPoints: seg.segmentPoints,
    }
  })

  const totalMeters = Math.max(1, Math.round(distances[endId]))
  const rawMinutes = totalMeters / WALKING_SPEED_M_PER_MIN
  const estimatedMinutes = Math.max(1, Math.round(rawMinutes))
  const timeText = rawMinutes < 0.7 ? '< 1 min' : `~${estimatedMinutes} min`

  return {
    success: true,
    sameLocation: false,
    startLocation: startNode,
    endLocation: endNode,
    totalMeters,
    estimatedMinutes,
    timeText,
    pathNodes,
    points,
    steps,
    summary: {
      distanceText: `~${totalMeters} m`,
      timeText,
      stepCount: steps.length,
    },
  }
}

/**
 * Chains 2 or more campus stops (e.g. Start -> Stop 1 -> Stop 2 -> Destination)
 * strictly along the blue walkable paths, merging steps and totals cleanly.
 */
export function findMultiStopPath(stopIds, customGraph = null) {
  const cleanIds = Array.isArray(stopIds) ? stopIds.filter(Boolean) : []
  if (cleanIds.length < 2) return null

  // Collapse consecutive duplicates while preserving distinct legs
  const deduped = []
  for (const id of cleanIds) {
    if (deduped.length === 0 || deduped[deduped.length - 1] !== id) {
      deduped.push(id)
    }
  }

  if (deduped.length === 1) {
    return findShortestPath(deduped[0], deduped[0], customGraph)
  }

  if (deduped.length === 2) {
    return findShortestPath(deduped[0], deduped[1], customGraph)
  }

  const legs = []
  for (let i = 0; i < deduped.length - 1; i++) {
    const leg = findShortestPath(deduped[i], deduped[i + 1], customGraph)
    if (!leg.success) return leg
    legs.push(leg)
  }

  const combinedNodes = []
  const combinedPoints = []
  const combinedSteps = []
  let totalMeters = 0

  legs.forEach((leg, legIdx) => {
    totalMeters += leg.totalMeters
    const nodesToAdd = legIdx === 0 ? leg.pathNodes : leg.pathNodes.slice(1)
    const ptsToAdd = legIdx === 0 ? leg.points : leg.points.slice(1)
    combinedNodes.push(...nodesToAdd)
    combinedPoints.push(...ptsToAdd)

    leg.steps.forEach((step) => {
      combinedSteps.push({
        ...step,
        stepNumber: combinedSteps.length + 1,
        legIndex: legIdx,
        legLabel: `${leg.startLocation.label} → ${leg.endLocation.label}`,
      })
    })
  })

  const rawMinutes = totalMeters / WALKING_SPEED_M_PER_MIN
  const estimatedMinutes = Math.max(1, Math.round(rawMinutes))
  const timeText = rawMinutes < 0.7 ? '< 1 min' : `~${estimatedMinutes} min`

  return {
    success: true,
    sameLocation: false,
    isMultiStop: true,
    stopIds: deduped,
    waypointIds: deduped.slice(1, -1),
    startLocation: legs[0].startLocation,
    endLocation: legs[legs.length - 1].endLocation,
    totalMeters,
    estimatedMinutes,
    timeText,
    pathNodes: combinedNodes,
    points: combinedPoints,
    steps: combinedSteps,
    summary: {
      distanceText: `~${totalMeters} m`,
      timeText,
      stepCount: combinedSteps.length,
      stopCount: deduped.length,
    },
  }
}
