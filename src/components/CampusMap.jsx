import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Users } from 'lucide-react'
import {
  BUILDINGS,
  BUILDING_CONNECTORS,
  CAMPUS_BOUNDARY,
  CAMPUS_ZONES,
  CONTEXT_ROADS,
  ELEVATED_STRUCTURES,
  MAP_SPACE,
  TREES,
  WALKABLE_PATHS_VISUAL,
} from '../data/campusGeometry'
import { isInsideCampusBoundary } from '../utils/geoTransform'
import { MEET_PIN_ID } from '../utils/meetPin'
import CategoryIcon from './CategoryIcon'
import MapControls from './MapControls'
import MapLegend from './MapLegend'

const MIN_SCALE = 1
const MAX_SCALE = 4
const ZOOM_STEP = 0.35
const ROTATE_STEP = 20

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val))
}

function normalizeDeltaDeg(deg) {
  return ((((deg + 180) % 360) + 360) % 360) - 180
}

function normalizeDeg360(deg) {
  return ((deg % 360) + 360) % 360
}

function pointsToStr(pts) {
  return pts.map(([x, y]) => `${x},${y}`).join(' ')
}

function fitRectSize(vw, vh) {
  const aspect = MAP_SPACE.fitBounds.width / MAP_SPACE.fitBounds.height
  if (vw <= 0 || vh <= 0) return { width: 0, height: 0 }
  if (vw / vh > aspect) {
    const height = vh
    return { width: height * aspect, height }
  }
  return { width: vw, height: vw / aspect }
}

function clampPan(pan, scale, stageSize, rotation = 0) {
  const rad = (rotation * Math.PI) / 180
  const cos = Math.abs(Math.cos(rad))
  const sin = Math.abs(Math.sin(rad))
  const rotatedW = stageSize.width * cos + stageSize.height * sin
  const rotatedH = stageSize.width * sin + stageSize.height * cos
  const slack = 72
  const limitX = Math.max(slack, (rotatedW * scale - stageSize.width) / 2 + slack)
  const limitY = Math.max(slack, (rotatedH * scale - stageSize.height) / 2 + slack)
  return {
    x: clamp(pan.x, -limitX, limitX),
    y: clamp(pan.y, -limitY, limitY),
  }
}

const CampusMap = forwardRef(function CampusMap(
  {
    locations,
    allLocations,
    selectedId,
    onSelect,
    route = null,
    activeStepIndex = 0,
    fromId = '',
    waypointIds = [],
    toId = '',
    geoStatus = 'idle',
    geoCoords = null,
    onToggleLocation,
    meetPin = null,
    meetPinSelected = false,
    onDropMeetPin,
    onSelectMeetPin,
    headingUp = false,
    effectiveHeading = null,
    headingRotation = null,
    onToggleHeadingUp,
    onDisableHeadingUp,
    mapTheme = 'light',
    onToggleTheme,
    legendOpen = false,
    onToggleLegend,
    alertIssues = [],
    onSelectAlertIssue,
  },
  ref,
) {
  const viewportRef = useRef(null)
  const pointersRef = useRef(new Map())
  const panStartRef = useRef(null)
  const rotateStartRef = useRef(null)
  const pinchStartRef = useRef(null)
  const holdRef = useRef(null)
  const suppressClickRef = useRef(false)

  const [stageSize, setStageSize] = useState({ width: 0, height: 0 })
  const [scale, setScale] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [rotation, setRotation] = useState(0)
  const [isInteracting, setIsInteracting] = useState(false)
  const [holdRipple, setHoldRipple] = useState(null)
  const [pinToast, setPinToast] = useState('')

  const scaleRef = useRef(1)
  const panRef = useRef({ x: 0, y: 0 })
  const rotationRef = useRef(0)
  const sizeRef = useRef({ width: 0, height: 0 })

  const activeRotation = headingUp && headingRotation !== null ? headingRotation : rotation

  useEffect(() => {
    scaleRef.current = scale
  }, [scale])

  useEffect(() => {
    panRef.current = pan
  }, [pan])

  useEffect(() => {
    rotationRef.current = activeRotation
  }, [activeRotation])

  useEffect(() => {
    sizeRef.current = stageSize
  }, [stageSize])

  // Measure viewport and maintain aspect ratio
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return undefined

    const measure = () => {
      const rect = el.getBoundingClientRect()
      const next = fitRectSize(rect.width, rect.height)
      sizeRef.current = next
      setStageSize(next)
      setPan((curr) => clampPan(curr, scaleRef.current, next, rotationRef.current))
    }

    measure()
    const obs = new ResizeObserver(measure)
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const clearHoldGesture = useCallback(() => {
    if (holdRef.current) {
      window.clearTimeout(holdRef.current.rippleTimer)
      window.clearTimeout(holdRef.current.fireTimer)
      holdRef.current = null
    }
    setHoldRipple(null)
  }, [])

  useEffect(() => () => clearHoldGesture(), [clearHoldGesture])

  const clientToMapCoords = useCallback((clientX, clientY) => {
    if (!viewportRef.current || !sizeRef.current.width) return null
    const rect = viewportRef.current.getBoundingClientRect()
    const fb = MAP_SPACE.fitBounds
    const sx = clientX - (rect.left + rect.width / 2) - panRef.current.x
    const sy = clientY - (rect.top + rect.height / 2) - panRef.current.y
    const rad = (-rotationRef.current * Math.PI) / 180
    const ux = (sx * Math.cos(rad) - sy * Math.sin(rad)) / scaleRef.current
    const uy = (sx * Math.sin(rad) + sy * Math.cos(rad)) / scaleRef.current
    return {
      x: fb.x + (ux / sizeRef.current.width + 0.5) * fb.width,
      y: fb.y + (uy / sizeRef.current.height + 0.5) * fb.height,
    }
  }, [])

  const fitCampus = useCallback(() => {
    onDisableHeadingUp?.()
    scaleRef.current = 1
    panRef.current = { x: 0, y: 0 }
    rotationRef.current = 0
    setScale(1)
    setPan({ x: 0, y: 0 })
    setRotation(0)
  }, [onDisableHeadingUp])

  const resetNorth = useCallback(() => {
    onDisableHeadingUp?.()
    // Snap to closest equivalent of 0 deg so CSS transition takes the shortest arc
    const curr = rotationRef.current
    const nearestZero = curr - normalizeDeltaDeg(curr)
    rotationRef.current = nearestZero
    const nextPan = clampPan(panRef.current, scaleRef.current, sizeRef.current, nearestZero)
    panRef.current = nextPan
    setRotation(nearestZero)
    setPan(nextPan)
  }, [onDisableHeadingUp])

  const rotateBy = useCallback(
    (deltaDeg) => {
      onDisableHeadingUp?.()
      const nextRot = rotationRef.current + deltaDeg
      rotationRef.current = nextRot
      const nextPan = clampPan(panRef.current, scaleRef.current, sizeRef.current, nextRot)
      panRef.current = nextPan
      setRotation(nextRot)
      setPan(nextPan)
    },
    [onDisableHeadingUp],
  )

  const focusPoint = useCallback((x, y, zoom = 1.85) => {
    if (!sizeRef.current.width) return
    const fb = MAP_SPACE.fitBounds
    const targetScale = clamp(Math.max(scaleRef.current, zoom), MIN_SCALE, MAX_SCALE)
    const dx = ((x - fb.x) / fb.width - 0.5) * sizeRef.current.width * targetScale
    const dy = ((y - fb.y) / fb.height - 0.5) * sizeRef.current.height * targetScale
    const rad = (rotationRef.current * Math.PI) / 180
    const rx = dx * Math.cos(rad) - dy * Math.sin(rad)
    const ry = dx * Math.sin(rad) + dy * Math.cos(rad)
    const nextPan = clampPan({ x: -rx, y: -ry }, targetScale, sizeRef.current, rotationRef.current)
    scaleRef.current = targetScale
    panRef.current = nextPan
    setScale(targetScale)
    setPan(nextPan)
  }, [])

  useImperativeHandle(
    ref,
    () => ({
      fitCampus,
      focusPoint,
      resetNorth,
      rotateBy,
    }),
    [fitCampus, focusPoint, resetNorth, rotateBy],
  )

  const zoomBy = useCallback((delta, anchorClient = null) => {
    const prevScale = scaleRef.current
    const nextScale = Number(clamp(prevScale + delta, MIN_SCALE, MAX_SCALE).toFixed(2))
    if (nextScale === prevScale) return

    let nextPan = panRef.current
    if (anchorClient && viewportRef.current) {
      const rect = viewportRef.current.getBoundingClientRect()
      const cx = anchorClient.x - (rect.left + rect.width / 2)
      const cy = anchorClient.y - (rect.top + rect.height / 2)
      const ratio = nextScale / prevScale
      nextPan = {
        x: cx - (cx - panRef.current.x) * ratio,
        y: cy - (cy - panRef.current.y) * ratio,
      }
    }

    const clamped = clampPan(nextPan, nextScale, sizeRef.current, rotationRef.current)
    scaleRef.current = nextScale
    panRef.current = clamped
    setScale(nextScale)
    setPan(clamped)
  }, [])

  // Wheel / trackpad zoom
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return undefined

    const onWheel = (e) => {
      e.preventDefault()
      if (e.shiftKey || e.altKey) {
        rotateBy(e.deltaY > 0 ? 10 : -10)
        return
      }
      const delta = e.deltaY > 0 ? -ZOOM_STEP * 0.7 : ZOOM_STEP * 0.7
      zoomBy(delta, { x: e.clientX, y: e.clientY })
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomBy, rotateBy])

  // Pointer drag, Alt/Right-click drag rotate, and two-finger pinch + twist
  function capturePointerSafely(pointerId) {
    try {
      if (viewportRef.current && !viewportRef.current.hasPointerCapture?.(pointerId)) {
        viewportRef.current.setPointerCapture(pointerId)
      }
    } catch {
      // Ignore synthetic or already-released pointer captures
    }
  }

  function handlePointerDown(e) {
    if (e.target.closest('.map-controls-stack, .map-legend, .map-compass')) return

    const isRotateDrag =
      e.pointerType === 'mouse' && (e.button === 2 || (e.button === 0 && (e.altKey || e.shiftKey)))
    if (e.pointerType === 'mouse' && e.button !== 0 && !isRotateDrag) return

    if (pointersRef.current.size === 0) {
      suppressClickRef.current = false
    }

    if (isRotateDrag && viewportRef.current) {
      capturePointerSafely(e.pointerId)
      const rect = viewportRef.current.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      rotateStartRef.current = {
        pointerId: e.pointerId,
        startAngle: (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI,
        startX: e.clientX,
        cx,
        cy,
        rotation: rotationRef.current,
      }
      panStartRef.current = null
      pinchStartRef.current = null
      setIsInteracting(true)
      return
    }

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (pointersRef.current.size === 1) {
      panStartRef.current = {
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        pan: { ...panRef.current },
      }
      pinchStartRef.current = null
      setIsInteracting(true)

      if (onDropMeetPin && viewportRef.current && !e.target.closest('.map-pin')) {
        clearHoldGesture()
        const rect = viewportRef.current.getBoundingClientRect()
        const clientX = e.clientX
        const clientY = e.clientY
        const relX = clientX - rect.left
        const relY = clientY - rect.top
        const rippleTimer = window.setTimeout(() => {
          setHoldRipple({ x: relX, y: relY })
        }, 140)
        const fireTimer = window.setTimeout(() => {
          const pt = clientToMapCoords(clientX, clientY)
          clearHoldGesture()
          panStartRef.current = null
          suppressClickRef.current = true
          setIsInteracting(false)
          if (!pt) return
          if (isInsideCampusBoundary(pt.x, pt.y)) {
            setPinToast('')
            onDropMeetPin({ x: Math.round(pt.x), y: Math.round(pt.y) })
          } else {
            setPinToast('Hold inside the red campus boundary to drop a Meet-Up pin.')
            window.setTimeout(() => setPinToast(''), 2600)
          }
        }, 480)
        holdRef.current = { pointerId: e.pointerId, x: clientX, y: clientY, rippleTimer, fireTimer }
      }
    } else if (pointersRef.current.size === 2 && viewportRef.current) {
      clearHoldGesture()
      suppressClickRef.current = true
      for (const pid of pointersRef.current.keys()) {
        capturePointerSafely(pid)
      }
      const pts = Array.from(pointersRef.current.values())
      const rect = viewportRef.current.getBoundingClientRect()
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
      const angle = (Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI
      const mid = {
        x: (pts[0].x + pts[1].x) / 2 - (rect.left + rect.width / 2),
        y: (pts[0].y + pts[1].y) / 2 - (rect.top + rect.height / 2),
      }
      pinchStartRef.current = {
        dist,
        angle,
        mid,
        scale: scaleRef.current,
        rotation: rotationRef.current,
        pan: { ...panRef.current },
      }
      panStartRef.current = null
      setIsInteracting(true)
    }
  }

  function handlePointerMove(e) {
    if (rotateStartRef.current?.pointerId === e.pointerId) {
      onDisableHeadingUp?.()
      const r = rotateStartRef.current
      const angle = (Math.atan2(e.clientY - r.cy, e.clientX - r.cx) * 180) / Math.PI
      const delta = normalizeDeltaDeg(angle - r.startAngle)
      const nextRot = r.rotation + delta
      rotationRef.current = nextRot
      const nextPan = clampPan(panRef.current, scaleRef.current, sizeRef.current, nextRot)
      panRef.current = nextPan
      setRotation(nextRot)
      setPan(nextPan)
      return
    }

    if (!pointersRef.current.has(e.pointerId)) return
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (pointersRef.current.size === 2 && pinchStartRef.current && viewportRef.current) {
      const pts = Array.from(pointersRef.current.values())
      const rect = viewportRef.current.getBoundingClientRect()
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
      const angle = (Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI
      const mid = {
        x: (pts[0].x + pts[1].x) / 2 - (rect.left + rect.width / 2),
        y: (pts[0].y + pts[1].y) / 2 - (rect.top + rect.height / 2),
      }
      const pinch = pinchStartRef.current
      if (pinch.dist <= 6) return

      const nextScale = Number(clamp((dist / pinch.dist) * pinch.scale, MIN_SCALE, MAX_SCALE).toFixed(2))
      const angleDelta = normalizeDeltaDeg(angle - pinch.angle)
      if (Math.abs(angleDelta) > 4) {
        onDisableHeadingUp?.()
      }
      const nextRot = pinch.rotation + angleDelta
      const ratio = nextScale / pinch.scale
      const rad = (angleDelta * Math.PI) / 180

      // Keep the map point under the initial two-finger midpoint locked under the current midpoint
      const vx = pinch.mid.x - pinch.pan.x
      const vy = pinch.mid.y - pinch.pan.y
      const rvx = (vx * Math.cos(rad) - vy * Math.sin(rad)) * ratio
      const rvy = (vx * Math.sin(rad) + vy * Math.cos(rad)) * ratio

      const nextPan = clampPan(
        { x: mid.x - rvx, y: mid.y - rvy },
        nextScale,
        sizeRef.current,
        nextRot,
      )

      scaleRef.current = nextScale
      rotationRef.current = nextRot
      panRef.current = nextPan
      setScale(nextScale)
      setRotation(nextRot)
      setPan(nextPan)
      return
    }

    if (pointersRef.current.size === 1 && panStartRef.current?.pointerId === e.pointerId) {
      const start = panStartRef.current
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y)
      if (moved > 6) {
        suppressClickRef.current = true
        capturePointerSafely(e.pointerId)
        if (holdRef.current?.pointerId === e.pointerId) {
          clearHoldGesture()
        }
      } else {
        return
      }
      const nextPan = clampPan(
        {
          x: start.pan.x + (e.clientX - start.x),
          y: start.pan.y + (e.clientY - start.y),
        },
        scaleRef.current,
        sizeRef.current,
        rotationRef.current,
      )
      panRef.current = nextPan
      setPan(nextPan)
    }
  }

  function handlePointerUp(e) {
    if (holdRef.current?.pointerId === e.pointerId) {
      clearHoldGesture()
    }
    if (rotateStartRef.current?.pointerId === e.pointerId) {
      rotateStartRef.current = null
      setIsInteracting(false)
      return
    }

    pointersRef.current.delete(e.pointerId)
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null
    }
    if (pointersRef.current.size === 1) {
      const [remainingId, pos] = Array.from(pointersRef.current.entries())[0]
      panStartRef.current = {
        pointerId: remainingId,
        x: pos.x,
        y: pos.y,
        pan: { ...panRef.current },
      }
    } else if (pointersRef.current.size === 0) {
      panStartRef.current = null
      setIsInteracting(false)
      if (suppressClickRef.current) {
        window.setTimeout(() => {
          suppressClickRef.current = false
        }, 80)
      }
    }
  }

  function handleViewportClickCapture(e) {
    if (
      suppressClickRef.current &&
      !e.target.closest('.map-controls-stack, .map-legend, .map-compass')
    ) {
      e.stopPropagation()
      e.preventDefault()
      suppressClickRef.current = false
    }
  }

  // Keyboard navigation on map container
  function handleKeyDown(e) {
    if (e.target.closest('button, input, select')) return
    const panStep = 48
    if (e.key === '+' || e.key === '=') {
      e.preventDefault()
      zoomBy(ZOOM_STEP)
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault()
      zoomBy(-ZOOM_STEP)
    } else if (e.key.toLowerCase() === 'q') {
      e.preventDefault()
      rotateBy(-ROTATE_STEP)
    } else if (e.key.toLowerCase() === 'e') {
      e.preventDefault()
      rotateBy(ROTATE_STEP)
    } else if (e.key.toLowerCase() === 'n') {
      e.preventDefault()
      resetNorth()
    } else if (e.key === '0' || e.key.toLowerCase() === 'f') {
      e.preventDefault()
      fitCampus()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      setPan((p) => clampPan({ x: p.x + panStep, y: p.y }, scaleRef.current, sizeRef.current, rotationRef.current))
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      setPan((p) => clampPan({ x: p.x - panStep, y: p.y }, scaleRef.current, sizeRef.current, rotationRef.current))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setPan((p) => clampPan({ x: p.x, y: p.y + panStep }, scaleRef.current, sizeRef.current, rotationRef.current))
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setPan((p) => clampPan({ x: p.x, y: p.y - panStep }, scaleRef.current, sizeRef.current, rotationRef.current))
    }
  }

  // Ensure route endpoints & stops remain visible even if filtered out by search/category
  const displayLocations = useMemo(() => {
    const map = new Map(locations.map((loc) => [loc.id, loc]))
    for (const id of [selectedId, fromId, ...waypointIds, toId]) {
      if (id && !map.has(id)) {
        const match = allLocations.find((l) => l.id === id)
        if (match) map.set(id, match)
      }
    }
    return Array.from(map.values())
  }, [locations, allLocations, selectedId, fromId, waypointIds, toId])

  // Rotation-aware progressive & collision-avoidant label visibility
  const visibleLabelIds = useMemo(() => {
    const shown = new Set()
    const placedBoxes = []
    const fb = MAP_SPACE.fitBounds
    const pxPerMapUnit = stageSize.width ? (stageSize.width / fb.width) * scale : 1
    const cxMap = fb.x + fb.width / 2
    const cyMap = fb.y + fb.height / 2
    const rad = (activeRotation * Math.PI) / 180
    const cos = Math.cos(rad)
    const sin = Math.sin(rad)

    const prioritized = [...displayLocations].sort((a, b) => {
      const score = (loc) => {
        if (
          loc.id === selectedId ||
          loc.id === fromId ||
          loc.id === toId ||
          waypointIds.includes(loc.id)
        ) {
          return 0
        }
        return loc.priority
      }
      return score(a) - score(b)
    })

    for (const loc of prioritized) {
      const isSpecial =
        loc.id === selectedId ||
        loc.id === fromId ||
        loc.id === toId ||
        waypointIds.includes(loc.id)
      const alwaysShow = isSpecial || loc.priority === 1

      if (!alwaysShow && scale < 1.35) {
        continue
      }

      const dx = (loc.x - cxMap) * pxPerMapUnit
      const dy = (loc.y - cyMap) * pxPerMapUnit
      const sx = dx * cos - dy * sin
      const sy = dx * sin + dy * cos
      const halfW = Math.max(24, loc.shortLabel.length * 3.1 + 5)
      const box = { x1: sx - halfW, x2: sx + halfW, y1: sy + 12, y2: sy + 28 }

      const collides =
        !alwaysShow &&
        placedBoxes.some(
          (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2),
        )

      if (!collides) {
        shown.add(loc.id)
        placedBoxes.push(box)
      }
    }
    return shown
  }, [displayLocations, selectedId, fromId, waypointIds, toId, scale, activeRotation, stageSize.width])

  const fb = MAP_SPACE.fitBounds
  const scaleBarScreenPx = stageSize.width
    ? (MAP_SPACE.scaleBarPx / fb.width) * stageSize.width * scale
    : 48
  const normalizedHeading = Math.round(normalizeDeg360(-activeRotation))
  const isRotated = Math.abs(normalizeDeltaDeg(activeRotation)) > 1
  const activeStep =
    route?.success && !route.sameLocation ? route.steps?.[activeStepIndex] ?? null : null

  return (
    <div
      className={`campus-map campus-map--${mapTheme}`}
      tabIndex={0}
      aria-label="Interactive CMRIT campus map. Drag to pan, two-finger twist or Q and E keys to rotate, plus and minus to zoom, N to reset north, or F to fit campus."
      onKeyDown={handleKeyDown}
    >
      <div
        ref={viewportRef}
        className={`map-viewport ${isInteracting ? 'is-interacting' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClickCapture={handleViewportClickCapture}
        onContextMenu={(e) => e.preventDefault()}
      >
        {stageSize.width > 0 && (
          <div
            className="map-stage"
            style={{
              width: stageSize.width,
              height: stageSize.height,
              transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${scale}) rotate(${activeRotation}deg)`,
            }}
          >
            <svg
              className="campus-svg"
              viewBox={`${fb.x} ${fb.y} ${fb.width} ${fb.height}`}
              role="img"
              aria-label="CMRIT campus boundary, buildings, sports courts, parking, and walkable blue paths"
            >
              <defs>
                <pattern id="map-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                  <path d="M 32 0 L 0 0 0 32" fill="none" className="svg-grid-line" strokeWidth="0.6" />
                </pattern>
                <pattern
                  id="parking-stripes"
                  width="8"
                  height="8"
                  patternTransform="rotate(72)"
                  patternUnits="userSpaceOnUse"
                >
                  <line x1="0" y1="0" x2="0" y2="8" className="svg-parking-stripe" strokeWidth="1" />
                </pattern>
                <filter id="building-shadow" x="-15%" y="-15%" width="130%" height="130%">
                  <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#07101f" floodOpacity="0.22" />
                </filter>
              </defs>

              {/* Ambient Architectural Grid */}
              <rect x={fb.x} y={fb.y} width={fb.width} height={fb.height} className="svg-backdrop" />
              <rect x={fb.x} y={fb.y} width={fb.width} height={fb.height} fill="url(#map-grid)" />

              {/* Subdued External Road Context */}
              {CONTEXT_ROADS.map((road) => (
                <g key={road.id}>
                  <polyline points={pointsToStr(road.points)} className="svg-context-road" />
                </g>
              ))}

              {/* Campus Ground Fill inside Red Boundary */}
              <polygon points={pointsToStr(CAMPUS_BOUNDARY)} className="svg-campus-ground" />

              {/* Open Zones: Green Spaces, Courts, Football Turf, Parking */}
              {CAMPUS_ZONES.map((zone) => {
                const isSelected = selectedId === zone.locationId
                return (
                  <g
                    key={zone.id}
                    className={`svg-zone svg-zone--${zone.kind} ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => onSelect(zone.locationId)}
                  >
                    <polygon points={pointsToStr(zone.points)} className="svg-zone-fill" />
                    {zone.kind === 'parking' && (
                      <polygon points={pointsToStr(zone.points)} fill="url(#parking-stripes)" opacity="0.55" />
                    )}
                  </g>
                )
              })}

              {/* Subtle Football Field Pitch Markings */}
              <g className="svg-pitch-lines" pointerEvents="none">
                <line x1="366" y1="312" x2="409" y2="425" />
                <circle cx="388" cy="368" r="20" fill="none" />
              </g>

              {/* Basketball & Volleyball Court Markings */}
              <g className="svg-court-lines" pointerEvents="none">
                <line x1="325" y1="185" x2="342" y2="245" />
                <circle cx="333" cy="215" r="8" fill="none" />
                <line x1="390" y1="248" x2="447" y2="230" />
              </g>

              {/* Tree Canopies */}
              <g className="svg-trees" pointerEvents="none">
                {TREES.map((t, i) => (
                  <g key={`tree-${i}`}>
                    <circle cx={t.cx} cy={t.cy} r={t.r} className="svg-tree-canopy" />
                    <circle cx={t.cx - 1.5} cy={t.cy - 1.5} r={t.r * 0.48} className="svg-tree-highlight" />
                  </g>
                ))}
              </g>

              {/* Inter-building walkway connectors */}
              {BUILDING_CONNECTORS.map((c) => (
                <polygon key={c.id} points={pointsToStr(c.points)} className="svg-connector" />
              ))}

              {/* Walkable Blue Paths (Casing + Path Line) */}
              <g className="svg-walkways" pointerEvents="none">
                {WALKABLE_PATHS_VISUAL.map((p) => (
                  <polyline key={`${p.id}-casing`} points={pointsToStr(p.points)} className="svg-walkway-casing" />
                ))}
                {WALKABLE_PATHS_VISUAL.map((p) => (
                  <polyline key={p.id} points={pointsToStr(p.points)} className="svg-walkway-line" />
                ))}
              </g>

              {/* Building Footprints */}
              <g filter="url(#building-shadow)">
                {BUILDINGS.map((b) => {
                  const isSelected = selectedId === b.locationId
                  const isStart = fromId === b.locationId
                  const isDest = toId === b.locationId
                  const cls = [
                    'svg-building',
                    `svg-building--${b.kind}`,
                    isSelected ? 'is-selected' : '',
                    isStart ? 'is-start' : '',
                    isDest ? 'is-dest' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')

                  return (
                    <polygon
                      key={b.id}
                      points={pointsToStr(b.points)}
                      className={cls}
                      onClick={() => onSelect(b.locationId)}
                    />
                  )
                })}
              </g>

              {/* Elevated Mid-Air Circular Structure (2nd-4th Floor, No Label) */}
              <g className="svg-elevated-group" filter="url(#building-shadow)" pointerEvents="none">
                {ELEVATED_STRUCTURES.map((el) => (
                  <g key={el.id}>
                    <circle cx={el.cx} cy={el.cy} r={el.r} className="svg-elevated-circle" />
                    <circle cx={el.cx} cy={el.cy} r={el.r * 0.64} className="svg-elevated-inner" />
                  </g>
                ))}
              </g>

              {/* Red Campus Boundary */}
              <polygon points={pointsToStr(CAMPUS_BOUNDARY)} className="svg-boundary-halo" pointerEvents="none" />
              <polygon points={pointsToStr(CAMPUS_BOUNDARY)} className="svg-boundary-line" pointerEvents="none" />

              {/* Active Walking Route Overlay */}
              {route?.success && !route.sameLocation && route.points?.length > 1 && (
                <g className="svg-route" pointerEvents="none">
                  <polyline points={pointsToStr(route.points)} className="svg-route-halo" />
                  <polyline
                    key={`${fromId}-${toId}-${route.points.length}`}
                    points={pointsToStr(route.points)}
                    className="svg-route-line"
                    pathLength="100"
                  />
                  {activeStep?.segmentPoints?.length > 1 && (
                    <polyline
                      points={pointsToStr(activeStep.segmentPoints)}
                      className="svg-route-active-step"
                    />
                  )}
                  {route.points.slice(1, -1).map(([wx, wy], i) => (
                    <circle key={`wp-${i}`} cx={wx} cy={wy} r="2.8" className="svg-route-node" />
                  ))}
                  <circle
                    cx={route.points[0][0]}
                    cy={route.points[0][1]}
                    r="4"
                    className="svg-route-endpoint svg-route-endpoint--start"
                  />
                  <circle
                    cx={route.points[route.points.length - 1][0]}
                    cy={route.points[route.points.length - 1][1]}
                    r="4.5"
                    className="svg-route-endpoint svg-route-endpoint--dest"
                  />
                  {activeStep?.toPoint && (
                    <circle
                      cx={activeStep.toPoint[0]}
                      cy={activeStep.toPoint[1]}
                      r="5.5"
                      className="svg-route-next-turn"
                    />
                  )}
                </g>
              )}

              {/* Live GPS Marker */}
              {geoStatus === 'active' && geoCoords?.isCalibrated && geoCoords?.mapPoint && (
                <g className="svg-gps" pointerEvents="none">
                  <circle
                    cx={geoCoords.mapPoint.x}
                    cy={geoCoords.mapPoint.y}
                    r={Math.max(8, Math.min(90, geoCoords.accuracyPx))}
                    className="svg-gps-accuracy"
                  />
                  {effectiveHeading !== null && (
                    <path
                      d="M 0 0 L -11 -26 A 28 28 0 0 1 11 -26 Z"
                      transform={`translate(${geoCoords.mapPoint.x}, ${geoCoords.mapPoint.y}) rotate(${effectiveHeading})`}
                      className="svg-gps-cone"
                    />
                  )}
                  <circle cx={geoCoords.mapPoint.x} cy={geoCoords.mapPoint.y} r="9" className="svg-gps-pulse" />
                  <circle cx={geoCoords.mapPoint.x} cy={geoCoords.mapPoint.y} r="4.8" className="svg-gps-dot" />
                </g>
              )}
            </svg>

            {/* Interactive Crisp HTML Markers (Counter-rotated & inverse-scaled to remain upright & constant size) */}
            {displayLocations.map((loc) => {
              const isSelected = loc.id === selectedId
              const isStart = loc.id === fromId
              const isDest = loc.id === toId
              const stopNum = waypointIds.indexOf(loc.id) + 1
              const isStop = stopNum > 0 && !isStart && !isDest
              const showLabel = visibleLabelIds.has(loc.id)
              const leftPct = ((loc.x - fb.x) / fb.width) * 100
              const topPct = ((loc.y - fb.y) / fb.height) * 100

              const pinCls = [
                'map-pin',
                `map-pin--${loc.category}`,
                isSelected ? 'is-selected' : '',
                isStart ? 'is-start' : '',
                isDest ? 'is-dest' : '',
                isStop ? 'is-stop' : '',
              ]
                .filter(Boolean)
                .join(' ')

              return (
                <button
                  key={loc.id}
                  type="button"
                  className={pinCls}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    transform: `translate(-50%, -50%) rotate(${-activeRotation}deg) scale(${1 / scale})`,
                  }}
                  aria-label={`${loc.name}${loc.uncertainNote ? ' (review note available)' : ''}`}
                  aria-pressed={isSelected}
                  onClick={(e) => {
                    e.stopPropagation()
                    onSelect(loc.id)
                  }}
                >
                  {(isStart || isDest || isStop) && (
                    <span
                      className={`map-pin__badge ${
                        isStart ? 'is-start' : isDest ? 'is-dest' : 'is-stop'
                      }`}
                    >
                      {isStart ? 'A' : isDest ? 'B' : stopNum}
                    </span>
                  )}
                  <span className="map-pin__dot">
                    <CategoryIcon categoryId={loc.category} size={13} aria-hidden="true" />
                  </span>
                  {showLabel && (
                    <span className="map-pin__label">
                      {loc.shortLabel}
                      {loc.uncertainNote ? <span className="map-pin__star" aria-hidden="true">*</span> : null}
                    </span>
                  )}
                </button>
              )
            })}

            {/* Dropped "Meet Me Here" Pin */}
            {meetPin && (() => {
              const meetStopNum = waypointIds.indexOf(MEET_PIN_ID) + 1
              const meetIsStop = meetStopNum > 0 && fromId !== MEET_PIN_ID && toId !== MEET_PIN_ID
              return (
              <button
                type="button"
                className={`map-pin map-pin--meet ${meetPinSelected ? 'is-selected' : ''} ${
                  fromId === MEET_PIN_ID ? 'is-start' : ''
                } ${toId === MEET_PIN_ID ? 'is-dest' : ''} ${meetIsStop ? 'is-stop' : ''}`}
                style={{
                  left: `${((meetPin.x - fb.x) / fb.width) * 100}%`,
                  top: `${((meetPin.y - fb.y) / fb.height) * 100}%`,
                  transform: `translate(-50%, -50%) rotate(${-activeRotation}deg) scale(${1 / scale})`,
                }}
                aria-label={`Meet-Up pin: ${meetPin.label}`}
                aria-pressed={meetPinSelected}
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectMeetPin?.()
                }}
              >
                {(fromId === MEET_PIN_ID || toId === MEET_PIN_ID || meetIsStop) && (
                  <span
                    className={`map-pin__badge ${
                      fromId === MEET_PIN_ID ? 'is-start' : toId === MEET_PIN_ID ? 'is-dest' : 'is-stop'
                    }`}
                  >
                    {fromId === MEET_PIN_ID ? 'A' : toId === MEET_PIN_ID ? 'B' : meetStopNum}
                  </span>
                )}
                <span className="map-pin__dot">
                  <Users size={13} aria-hidden="true" />
                </span>
                <span className="map-pin__label">{meetPin.label}</span>
              </button>
              )
            })()}

            {/* Active Admin-Approved Public Alert Pins */}
            {alertIssues.map((issue) => {
              if (!Number.isFinite(issue.map_x) || !Number.isFinite(issue.map_y)) return null
              return (
                <button
                  key={`alert-${issue.id}`}
                  type="button"
                  className="map-pin map-pin--alert"
                  style={{
                    left: `${((issue.map_x - fb.x) / fb.width) * 100}%`,
                    top: `${((issue.map_y - fb.y) / fb.height) * 100}%`,
                    transform: `translate(-50%, -135%) rotate(${-activeRotation}deg) scale(${1 / scale})`,
                  }}
                  aria-label={`Campus alert: ${issue.title} at ${issue.location_name}`}
                  title={`${issue.title} (${issue.location_name})`}
                  onClick={(e) => {
                    e.stopPropagation()
                    onSelectAlertIssue?.(issue)
                  }}
                >
                  <span className="map-pin__dot">
                    <AlertTriangle size={12} aria-hidden="true" />
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {holdRipple && (
          <span
            className="map-hold-ripple"
            style={{ left: holdRipple.x, top: holdRipple.y }}
            aria-hidden="true"
          />
        )}

        {pinToast && (
          <div className="map-pin-toast" role="status" aria-live="polite">
            {pinToast}
          </div>
        )}
      </div>

      {/* Interactive Rotating Compass (Tap to snap North Up) */}
      <button
        type="button"
        className={`map-compass ${isRotated ? 'is-rotated' : ''}`}
        onClick={resetNorth}
        title={isRotated ? `Heading ${normalizedHeading}° — Tap to reset North up (N)` : MAP_SPACE.northNote}
        aria-label={isRotated ? `Map rotated ${normalizedHeading} degrees. Reset North up.` : 'Compass: North is up'}
      >
        <svg
          className="map-compass__dial"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          style={{ transform: `rotate(${activeRotation}deg)` }}
          aria-hidden="true"
        >
          <polygon points="12,2 15.5,12 12,10.5 8.5,12" fill="#dc2626" />
          <polygon points="12,22 15.5,12 12,13.5 8.5,12" fill="currentColor" opacity="0.38" />
        </svg>
        <span>N</span>
      </button>

      {/* Bottom-Left Graphic Scale Bar */}
      <div className="map-scale-bar" title={MAP_SPACE.scaleNote} aria-label="Approximate scale bar: 20 meters">
        <div
          className="map-scale-bar__line"
          style={{ width: `${clamp(Math.round(scaleBarScreenPx), 32, 140)}px` }}
        />
        <span className="map-scale-bar__text">~20 m (ref. scale)</span>
      </div>

      {/* Right-Side Map Controls */}
      <MapControls
        scale={scale}
        onZoomIn={() => zoomBy(ZOOM_STEP)}
        onZoomOut={() => zoomBy(-ZOOM_STEP)}
        onRotateLeft={() => rotateBy(-ROTATE_STEP)}
        onRotateRight={() => rotateBy(ROTATE_STEP)}
        onFitCampus={fitCampus}
        canZoomIn={scale < MAX_SCALE}
        canZoomOut={scale > MIN_SCALE}
        locationStatus={geoStatus}
        onToggleLocation={onToggleLocation}
        headingUp={headingUp}
        onToggleHeadingUp={onToggleHeadingUp}
        mapTheme={mapTheme}
        onToggleTheme={onToggleTheme}
        legendOpen={legendOpen}
        onToggleLegend={onToggleLegend}
      />

      {/* Compact Legend */}
      <MapLegend open={legendOpen} onClose={onToggleLegend} />
    </div>
  )
})

export default CampusMap
