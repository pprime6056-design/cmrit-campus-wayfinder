import { useCallback, useEffect, useRef, useState } from 'react'

function normalize360(deg) {
  return ((deg % 360) + 360) % 360
}

function shortestDelta(fromDeg, toDeg) {
  return ((((toDeg - fromDeg + 180) % 360) + 360) % 360) - 180
}

function getScreenOrientationOffset() {
  if (typeof window === 'undefined') return 0
  const angle = window.screen?.orientation?.angle
  return Number.isFinite(angle) ? angle : 0
}

/**
 * Tracks walking heading using GPS course-over-ground (when moving >= 0.6 m/s)
 * and device compass orientation events, returning both compass bearing (0..360)
 * and a shortest-arc cumulative map rotation (-bearing).
 */
export function useCompassHeading({ enabled, gpsHeading = null, gpsHeadingRotation = null, gpsSpeed = null }) {
  const [compassState, setCompassState] = useState({ heading: null, rotation: null })
  const smoothedRef = useRef(null)
  const cumulativeRotRef = useRef(0)

  const requestCompassPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return false
    }
    const DOE = window.DeviceOrientationEvent
    if (typeof DOE.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission()
        return res === 'granted'
      } catch {
        return false
      }
    }
    return true
  }, [])

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return undefined
    }

    const handleOrientation = (event) => {
      let rawHeading = null

      if (typeof event.webkitCompassHeading === 'number' && Number.isFinite(event.webkitCompassHeading)) {
        rawHeading = event.webkitCompassHeading
      } else if (typeof event.alpha === 'number' && Number.isFinite(event.alpha)) {
        if (event.type === 'deviceorientationabsolute' || event.absolute === true) {
          rawHeading = 360 - event.alpha
        }
      }

      if (rawHeading === null) return

      const adjusted = normalize360(rawHeading + getScreenOrientationOffset())
      if (smoothedRef.current === null) {
        smoothedRef.current = adjusted
      } else {
        const delta = shortestDelta(smoothedRef.current, adjusted)
        if (Math.abs(delta) < 1.5) return
        smoothedRef.current = normalize360(smoothedRef.current + delta * 0.28)
      }

      const heading = Math.round(smoothedRef.current)
      const currMod = normalize360(cumulativeRotRef.current)
      const desiredMod = normalize360(-heading)
      const rotStep = shortestDelta(currMod, desiredMod)
      cumulativeRotRef.current = cumulativeRotRef.current + rotStep

      setCompassState({
        heading,
        rotation: cumulativeRotRef.current,
      })
    }

    window.addEventListener('deviceorientationabsolute', handleOrientation, true)
    window.addEventListener('deviceorientation', handleOrientation, true)

    return () => {
      window.removeEventListener('deviceorientationabsolute', handleOrientation, true)
      window.removeEventListener('deviceorientation', handleOrientation, true)
    }
  }, [enabled])

  const hasWalkingGps =
    typeof gpsHeading === 'number' &&
    Number.isFinite(gpsHeading) &&
    (gpsSpeed === null || gpsSpeed >= 0.6)

  const effectiveHeading = hasWalkingGps
    ? Math.round(normalize360(gpsHeading))
    : enabled
      ? compassState.heading
      : null

  const headingRotation = enabled
    ? hasWalkingGps
      ? gpsHeadingRotation ?? -Math.round(normalize360(gpsHeading))
      : compassState.rotation
    : null

  return {
    effectiveHeading,
    headingRotation,
    requestCompassPermission,
  }
}
