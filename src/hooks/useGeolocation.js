import { useCallback, useEffect, useRef, useState } from 'react'
import { MAP_SPACE } from '../data/campusGeometry'
import { GEO_CALIBRATION } from '../data/geoCalibration'
import { navigationNodes } from '../data/navigationGraph'
import {
  buildAffineTransform,
  findNearestWalkwayNode,
  isInsideCampusBoundary,
} from '../utils/geoTransform'

/**
 * Session-only Geolocation hook.
 * - Never requests permission automatically on mount.
 * - Explains usage before triggering browser prompt.
 * - Uses watchPosition once granted and allows stopping at any time.
 * - Never stores, logs, or transmits coordinates.
 */
export function useGeolocation() {
  const [status, setStatus] = useState('idle')
  // status: 'idle' | 'explaining' | 'requesting' | 'active' | 'denied' | 'unavailable'
  const [coords, setCoords] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const watchIdRef = useRef(null)
  const headingRotRef = useRef(0)

  const clearWatch = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
  }, [])

  useEffect(() => clearWatch, [clearWatch])

  const openPermissionPrompt = useCallback(() => {
    if (status === 'active' || status === 'requesting') return
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unavailable')
      setErrorMessage('Geolocation is not supported in this browser.')
      return
    }
    setErrorMessage('')
    setStatus('explaining')
  }, [status])

  const dismissPrompt = useCallback(() => {
    setStatus((prev) => (prev === 'explaining' ? 'idle' : prev))
  }, [])

  const startTracking = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unavailable')
      setErrorMessage('Geolocation is not supported in this browser.')
      return
    }

    clearWatch()
    setErrorMessage('')
    setStatus('requesting')

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy, heading, speed } = position.coords
        const project = buildAffineTransform(GEO_CALIBRATION)
        const mapPoint = project ? project(latitude, longitude) : null
        const insideCampus = mapPoint ? isInsideCampusBoundary(mapPoint.x, mapPoint.y) : null
        const nearestWalkway =
          mapPoint && insideCampus ? findNearestWalkwayNode(mapPoint.x, mapPoint.y, navigationNodes) : null

        let headingRotation = null
        if (Number.isFinite(heading)) {
          const desiredMod = ((-heading % 360) + 360) % 360
          const currMod = ((headingRotRef.current % 360) + 360) % 360
          const step = ((((desiredMod - currMod + 180) % 360) + 360) % 360) - 180
          headingRotRef.current += step
          headingRotation = headingRotRef.current
        }

        setCoords({
          lat: latitude,
          lng: longitude,
          accuracyMeters: Math.round(accuracy || 0),
          accuracyPx: (accuracy || 0) / MAP_SPACE.metersPerPixel,
          heading: Number.isFinite(heading) ? heading : null,
          headingRotation,
          speed: Number.isFinite(speed) ? speed : null,
          isCalibrated: Boolean(project),
          mapPoint,
          insideCampus,
          nearestWalkway,
          poorAccuracy: (accuracy || 0) > GEO_CALIBRATION.maxAcceptableAccuracyMeters,
        })
        setStatus('active')
      },
      (err) => {
        clearWatch()
        setCoords(null)
        if (err.code === err.PERMISSION_DENIED) {
          setStatus('denied')
          setErrorMessage(
            'Location access was denied. You can re-enable it in your browser site settings whenever you want.',
          )
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setStatus('unavailable')
          setErrorMessage('Your device could not determine a GPS position right now.')
        } else {
          setStatus('unavailable')
          setErrorMessage('Location request timed out. Move to an open outdoor area and try again.')
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000,
      },
    )
  }, [clearWatch])

  const stopTracking = useCallback(() => {
    clearWatch()
    setCoords(null)
    setErrorMessage('')
    setStatus('idle')
  }, [clearWatch])

  return {
    status,
    coords,
    errorMessage,
    openPermissionPrompt,
    dismissPrompt,
    startTracking,
    stopTracking,
  }
}
