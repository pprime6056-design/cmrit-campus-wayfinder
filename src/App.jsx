import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Flag,
  Info,
  MapPin,
  Navigation,
  X,
} from 'lucide-react'
import {
  getSelectedOffice,
  resolveBlockId,
  toOfficeSelectionId,
} from './data/buildingDirectory'
import { categories } from './data/categories'
import { filterLocations, getLocationById, locations } from './data/locations'
import { useCompassHeading } from './hooks/useCompassHeading'
import { useGeolocation } from './hooks/useGeolocation'
import { findMultiStopPath } from './utils/dijkstra'
import {
  MEET_PIN_ID,
  buildMeetPinGraph,
  parseMeetPinFromSearch,
  suggestMeetPinLabel,
} from './utils/meetPin'
import { computeWalkProgress } from './utils/walkProgress'
import ActiveWalkBanner from './components/ActiveWalkBanner'
import BottomSheet from './components/BottomSheet'
import CampusMap from './components/CampusMap'
import IssuesPanel from './components/IssuesPanel'
import LocationBanner from './components/LocationBanner'
import LocationDetails from './components/LocationDetails'
import MeetPinPanel from './components/MeetPinPanel'
import NavigationPanel, { MY_LOCATION_ID } from './components/NavigationPanel'
import ReferenceNotesModal from './components/ReferenceNotesModal'
import SearchDirectory from './components/SearchDirectory'
import {
  fetchIssues,
  getAdminSession,
  subscribeAdminAuth,
  subscribeToIssues,
} from './services/issueService'
import './App.css'

function getValidLocationIdFromSearch(paramName) {
  if (typeof window === 'undefined') return null
  const raw = new URLSearchParams(window.location.search).get(paramName)?.trim()
  if (!raw) return null
  return getLocationById(raw)?.id ?? null
}

function getInitialQrStartId() {
  return getValidLocationIdFromSearch('from') ?? ''
}

function getInitialQrDestId() {
  return getValidLocationIdFromSearch('to') ?? ''
}

function getInitialMeetPin() {
  if (typeof window === 'undefined') return null
  return parseMeetPinFromSearch(window.location.search)
}

export default function App() {
  const mapRef = useRef(null)

  const [categoryId, setCategoryId] = useState('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(
    () => getValidLocationIdFromSearch('location') ?? (getInitialQrDestId() || null),
  )
  const [officeHint, setOfficeHint] = useState(null)
  const [meetPin, setMeetPin] = useState(() => getInitialMeetPin())
  const [meetPinSelected, setMeetPinSelected] = useState(false)
  const [fromId, setFromId] = useState(() => getInitialQrStartId())
  const [waypointIds, setWaypointIds] = useState([])
  const [toId, setToId] = useState(() => {
    const explicitTo = getInitialQrDestId()
    if (explicitTo) return explicitTo
    return getInitialMeetPin() ? MEET_PIN_ID : ''
  })
  const [activeTab, setActiveTab] = useState(() =>
    getInitialQrStartId() || getInitialQrDestId() || getInitialMeetPin()
      ? 'directions'
      : 'explore',
  )

  const [desktopPanelOpen, setDesktopPanelOpen] = useState(true)
  const [mobileSnap, setMobileSnap] = useState(() =>
    getInitialQrStartId() || getInitialQrDestId() || getInitialMeetPin()
      ? 'half'
      : 'peek',
  )
  const [mapTheme, setMapTheme] = useState('light')
  const [legendOpen, setLegendOpen] = useState(true)
  const [notesOpen, setNotesOpen] = useState(false)
  const [headingUp, setHeadingUp] = useState(false)
  const [previewStepIndex, setPreviewStepIndex] = useState(0)

  // Campus Issue Reporting & Admin Resolution state
  const [issues, setIssues] = useState([])
  const [issuesLoading, setIssuesLoading] = useState(false)
  const [issuesError, setIssuesError] = useState('')
  const [backendMode, setBackendMode] = useState('preview')
  const [adminSession, setAdminSession] = useState(null)
  const [draftIssueSpot, setDraftIssueSpot] = useState(null)
  const [issuesPreferredSubTab, setIssuesPreferredSubTab] = useState('feed')

  const loadIssuesData = useCallback(async () => {
    setIssuesLoading(true)
    setIssuesError('')
    try {
      const result = await fetchIssues()
      setBackendMode(result.mode)
      setIssues(result.issues)
    } catch (err) {
      setIssuesError(err.message || 'Could not load issues.')
    } finally {
      setIssuesLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.resolve().then(async () => {
      try {
        const [result, session] = await Promise.all([fetchIssues(), getAdminSession()])
        if (!active) return
        setBackendMode(result.mode)
        setIssues(result.issues)
        setAdminSession(session)
      } catch (err) {
        if (!active) return
        setIssuesError(err.message || 'Could not load issues.')
      }
    })

    const unsubIssues = subscribeToIssues(() => {
      if (active) loadIssuesData()
    })
    const unsubAuth = subscribeAdminAuth((session) => {
      if (active) setAdminSession(session)
    })

    return () => {
      active = false
      unsubIssues()
      unsubAuth()
    }
  }, [loadIssuesData])

  const geo = useGeolocation()
  const compass = useCompassHeading({
    enabled: headingUp && geo.status === 'active',
    gpsHeading: geo.coords?.heading ?? null,
    gpsHeadingRotation: geo.coords?.headingRotation ?? null,
    gpsSpeed: geo.coords?.speed ?? null,
  })

  // Sync ?location= and ?pin= URL params cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    if (selectedId) {
      url.searchParams.set('location', selectedId)
    } else {
      url.searchParams.delete('location')
    }
    if (meetPin) {
      url.searchParams.set('pin', `${Math.round(meetPin.x)},${Math.round(meetPin.y)}`)
      if (meetPin.label?.trim()) {
        url.searchParams.set('label', meetPin.label.trim())
      } else {
        url.searchParams.delete('label')
      }
    } else {
      url.searchParams.delete('pin')
      url.searchParams.delete('label')
    }
    window.history.replaceState(null, '', url)
  }, [selectedId, meetPin])

  // If opened from a QR scan or Meet-Up pin link, frame that target/starting/meeting spot on the map
  useEffect(() => {
    const focusId =
      getInitialQrDestId() || getInitialQrStartId() || getValidLocationIdFromSearch('location')
    const initialPin = getInitialMeetPin()
    const target = focusId ? getLocationById(focusId) : initialPin
    if (!target) return undefined
    const raf = window.requestAnimationFrame(() => {
      mapRef.current?.focusPoint(target.x, target.y, 1.75)
    })
    return () => window.cancelAnimationFrame(raf)
  }, [])

  const visibleLocations = useMemo(
    () => filterLocations(categoryId, query),
    [categoryId, query],
  )

  const counts = useMemo(() => {
    const next = {}
    for (const cat of categories) {
      next[cat.id] = filterLocations(cat.id, query).length
    }
    return next
  }, [query])

  // Determine whether live GPS can be used as a walkway starting node
  const canUseMyLocation = Boolean(
    geo.status === 'active' &&
      geo.coords?.isCalibrated &&
      geo.coords?.insideCampus &&
      geo.coords?.nearestWalkway?.node,
  )

  const myLocationLabel = useMemo(() => {
    if (canUseMyLocation) {
      return `Live location (near ${geo.coords.nearestWalkway.node.label})`
    }
    if (geo.status === 'requesting') return 'Live location (locating…)'
    if (geo.status === 'explaining') return 'Live location (confirm GPS above)'
    if (geo.status === 'active' && !geo.coords?.insideCampus) return 'Live location (outside campus)'
    return 'Live location (enable GPS)'
  }, [canUseMyLocation, geo.status, geo.coords])

  const myLocationReason = useMemo(() => {
    if (geo.status === 'idle' && fromId === MY_LOCATION_ID) {
      return 'Location sharing is off. Enable live GPS to use your position as the starting point.'
    }
    if (geo.status === 'explaining' && fromId === MY_LOCATION_ID) {
      return 'Tap "Allow location" in the banner above to start routing from your live position.'
    }
    if (geo.status === 'requesting' && fromId === MY_LOCATION_ID) {
      return 'Waiting for your device GPS fix…'
    }
    if ((geo.status === 'denied' || geo.status === 'unavailable') && fromId === MY_LOCATION_ID) {
      return 'Live GPS is unavailable right now. Choose a campus block or gate as your start instead.'
    }
    if (geo.status !== 'active' || !geo.coords) return ''
    if (!geo.coords.isCalibrated) {
      return 'GPS-to-map alignment is not yet configured, so "Live location" cannot be linked to a walking path. Choose a campus block or gate above for image-based walking routes.'
    }
    if (!geo.coords.insideCampus) {
      return 'Your live location is outside the mapped campus boundary, so "Live location" cannot start an on-campus walking route.'
    }
    if (!geo.coords.nearestWalkway?.node) {
      return 'Your live location could not be matched closely enough to a mapped blue walking path.'
    }
    return ''
  }, [geo.status, geo.coords, fromId])

  // Resolve effective graph node IDs for routing (supports calibrated "My location" & inside-block office entries)
  const effectiveFromId = useMemo(() => {
    if (fromId === MY_LOCATION_ID) {
      return canUseMyLocation ? geo.coords.nearestWalkway.node.id : ''
    }
    return resolveBlockId(fromId)
  }, [fromId, canUseMyLocation, geo.coords])

  const resolvedWaypointIds = useMemo(
    () => waypointIds.map(resolveBlockId),
    [waypointIds],
  )

  const effectiveToId = useMemo(() => resolveBlockId(toId), [toId])
  const destinationOffice = useMemo(() => getSelectedOffice(toId), [toId])

  const meetPinGraph = useMemo(() => buildMeetPinGraph(meetPin), [meetPin])

  const routeStopIds = useMemo(() => {
    if (!effectiveFromId || !effectiveToId) return []
    return [effectiveFromId, ...resolvedWaypointIds.filter(Boolean), effectiveToId]
  }, [effectiveFromId, resolvedWaypointIds, effectiveToId])

  const route = useMemo(() => {
    if (routeStopIds.length < 2) return null
    return findMultiStopPath(routeStopIds, meetPinGraph)
  }, [routeStopIds, meetPinGraph])

  const walkProgress = useMemo(() => {
    if (
      geo.status !== 'active' ||
      !geo.coords?.isCalibrated ||
      !geo.coords?.insideCampus ||
      !geo.coords?.mapPoint
    ) {
      return null
    }
    return computeWalkProgress(route, geo.coords.mapPoint)
  }, [geo.status, geo.coords, route])

  const activeStepIndex = walkProgress
    ? walkProgress.stepIndex
    : Math.min(previewStepIndex, Math.max(0, (route?.steps?.length ?? 1) - 1))

  const selected = useMemo(() => getLocationById(selectedId), [selectedId])
  const selectedVisible = selected
    ? visibleLocations.some((l) => l.id === selected.id)
    : false

  function selectLocation(id) {
    setMeetPinSelected(false)
    setOfficeHint(null)
    setSelectedId(id)
    setActiveTab('explore')
    setDesktopPanelOpen(true)
    setMobileSnap('half')
    const loc = getLocationById(id)
    if (loc) {
      mapRef.current?.focusPoint(loc.x, loc.y, 1.75)
    }
  }

  function handleSelectOffice(office) {
    if (!office) return
    setMeetPinSelected(false)
    setOfficeHint(office)
    setSelectedId(office.blockId)
    setActiveTab('explore')
    setDesktopPanelOpen(true)
    setMobileSnap('half')
    const loc = getLocationById(office.blockId)
    if (loc) {
      mapRef.current?.focusPoint(loc.x, loc.y, 1.85)
    }
  }

  function handleDropMeetPin({ x, y }) {
    const label = suggestMeetPinLabel(x, y)
    setMeetPin({ x, y, label })
    setMeetPinSelected(true)
    setSelectedId(null)
    setActiveTab('explore')
    setDesktopPanelOpen(true)
    setMobileSnap('half')
  }

  function handleSelectMeetPin() {
    if (!meetPin) return
    setMeetPinSelected(true)
    setSelectedId(null)
    setActiveTab('explore')
    setDesktopPanelOpen(true)
    setMobileSnap('half')
    mapRef.current?.focusPoint(meetPin.x, meetPin.y, 1.75)
  }

  function handleRemoveMeetPin() {
    setMeetPin(null)
    setMeetPinSelected(false)
    if (fromId === MEET_PIN_ID) setFromId('')
    setWaypointIds((prev) => prev.map((id) => (id === MEET_PIN_ID ? '' : id)))
    if (toId === MEET_PIN_ID) setToId('')
  }

  function handleReportLocationIssue(location, floorLabel = '') {
    if (!location) return
    setDraftIssueSpot({
      locationId: location.id,
      locationName: location.name,
      floorLabel,
      roomOrArea:
        officeHint && officeHint.blockId === location.id ? officeHint.name : '',
      mapX: location.x,
      mapY: location.y,
    })
    setIssuesPreferredSubTab('report')
    setActiveTab('issues')
    setDesktopPanelOpen(true)
    setMobileSnap('half')
  }

  function handleReportMeetPinIssue(pin) {
    if (!pin) return
    setDraftIssueSpot({
      locationId: null,
      locationName: pin.label || 'Campus Spot',
      floorLabel: '',
      roomOrArea: '',
      mapX: pin.x,
      mapY: pin.y,
    })
    setIssuesPreferredSubTab('report')
    setActiveTab('issues')
    setDesktopPanelOpen(true)
    setMobileSnap('half')
  }

  function handleFocusIssueOnMap(x, y, locationId) {
    if (Number.isFinite(x) && Number.isFinite(y)) {
      mapRef.current?.focusPoint(x, y, 1.85)
    } else if (locationId) {
      const loc = getLocationById(locationId)
      if (loc) mapRef.current?.focusPoint(loc.x, loc.y, 1.85)
    }
    setMobileSnap('peek')
  }

  function handleSelectAlertIssue(issue) {
    setIssuesPreferredSubTab('feed')
    setActiveTab('issues')
    setDesktopPanelOpen(true)
    setMobileSnap('half')
    if (Number.isFinite(issue?.map_x) && Number.isFinite(issue?.map_y)) {
      mapRef.current?.focusPoint(issue.map_x, issue.map_y, 1.85)
    }
  }

  const alertIssues = useMemo(
    () => issues.filter((item) => item.public_alert && item.status !== 'resolved'),
    [issues],
  )

  const openIssuesCount = useMemo(
    () => issues.filter((item) => item.status !== 'resolved').length,
    [issues],
  )

  function clearFilters() {
    setCategoryId('all')
    setQuery('')
  }

  function resolveStartNodeId(candidateFromId) {
    if (candidateFromId === MY_LOCATION_ID) {
      return canUseMyLocation ? geo.coords.nearestWalkway.node.id : ''
    }
    return resolveBlockId(candidateFromId)
  }

  function revealRouteOnMapIfReady(nextFromId, nextWaypoints, nextToId, nextGraph = meetPinGraph) {
    const resolvedFrom = resolveStartNodeId(nextFromId)
    const resolvedTo = resolveBlockId(nextToId)
    if (!resolvedFrom || !resolvedTo) return false
    const stops = [resolvedFrom, ...nextWaypoints.map(resolveBlockId).filter(Boolean), resolvedTo]
    const check = findMultiStopPath(stops, nextGraph)
    if (check?.success && !check.sameLocation) {
      setMobileSnap('peek')
      mapRef.current?.fitCampus()
      return true
    }
    return false
  }

  function handleFromChange(nextFrom) {
    setFromId(nextFrom)
    setPreviewStepIndex(0)
    if (
      nextFrom === MY_LOCATION_ID &&
      (geo.status === 'idle' || geo.status === 'denied' || geo.status === 'unavailable')
    ) {
      geo.openPermissionPrompt()
    }
    revealRouteOnMapIfReady(nextFrom, waypointIds, toId)
  }

  function handleToChange(nextTo) {
    setToId(nextTo)
    setPreviewStepIndex(0)
    revealRouteOnMapIfReady(fromId, waypointIds, nextTo)
  }

  function handleAddWaypoint() {
    setWaypointIds((prev) => (prev.length < 3 ? [...prev, ''] : prev))
  }

  function handleWaypointChange(index, nextId) {
    const nextWaypoints = waypointIds.map((w, i) => (i === index ? nextId : w))
    setWaypointIds(nextWaypoints)
    setPreviewStepIndex(0)
    revealRouteOnMapIfReady(fromId, nextWaypoints, toId)
  }

  function handleRemoveWaypoint(index) {
    const nextWaypoints = waypointIds.filter((_, i) => i !== index)
    setWaypointIds(nextWaypoints)
    setPreviewStepIndex(0)
    revealRouteOnMapIfReady(fromId, nextWaypoints, toId)
  }

  function handleSetFrom(id) {
    setFromId(id)
    setPreviewStepIndex(0)
    setActiveTab('directions')
    setDesktopPanelOpen(true)
    if (!revealRouteOnMapIfReady(id, waypointIds, toId)) {
      setMobileSnap('half')
    }
  }

  function handleSetTo(id) {
    setToId(id)
    setPreviewStepIndex(0)
    setActiveTab('directions')
    setDesktopPanelOpen(true)
    if (!revealRouteOnMapIfReady(fromId, waypointIds, id)) {
      setMobileSnap('half')
    }
  }

  function handleSwapRoute() {
    const prevFrom = fromId
    const nextWaypoints = [...waypointIds].reverse()
    setFromId(toId)
    setWaypointIds(nextWaypoints)
    setToId(prevFrom)
    setPreviewStepIndex(0)
  }

  function handleClearRoute() {
    setFromId('')
    setWaypointIds([])
    setToId('')
    setPreviewStepIndex(0)
  }

  function handleReturnToMap() {
    setMobileSnap('peek')
    if (route?.success && !route.sameLocation) {
      mapRef.current?.fitCampus()
    }
  }

  function handleToggleLocation() {
    if (geo.status === 'active' || geo.status === 'requesting') {
      setHeadingUp(false)
      geo.stopTracking()
    } else if (geo.status === 'explaining') {
      geo.dismissPrompt()
    } else {
      geo.openPermissionPrompt()
    }
  }

  async function handleToggleHeadingUp() {
    if (headingUp) {
      setHeadingUp(false)
      mapRef.current?.resetNorth()
      return
    }
    await compass.requestCompassPermission()
    setHeadingUp(true)
    if (geo.status === 'idle' || geo.status === 'denied' || geo.status === 'unavailable') {
      geo.openPermissionPrompt()
    }
  }

  function handleOpenSteps() {
    setActiveTab('directions')
    setDesktopPanelOpen(true)
    setMobileSnap('half')
  }

  function handleGoClick() {
    const activeOfficeTarget =
      officeHint && officeHint.blockId === selectedId ? toOfficeSelectionId(officeHint.id) : ''
    const fallbackTo = activeOfficeTarget || selectedId || (meetPin ? MEET_PIN_ID : '')
    const nextTo = toId || fallbackTo
    setFromId(MY_LOCATION_ID)
    setPreviewStepIndex(0)
    if (!toId && fallbackTo) {
      setToId(fallbackTo)
    }
    setActiveTab('directions')
    setDesktopPanelOpen(true)
    if (!revealRouteOnMapIfReady(MY_LOCATION_ID, waypointIds, nextTo)) {
      setMobileSnap('half')
    }
    if (geo.status === 'idle' || geo.status === 'denied' || geo.status === 'unavailable') {
      geo.openPermissionPrompt()
    }
  }

  const peekLabel = useMemo(() => {
    if (route?.success && !route.sameLocation) {
      const stopExtra = route.isMultiStop ? ` (+${route.waypointIds.length} stop${route.waypointIds.length > 1 ? 's' : ''})` : ''
      return `${route.startLocation.label} → ${route.endLocation.label}${stopExtra} (${route.summary.distanceText})`
    }
    if (meetPinSelected && meetPin) return `Meet-Up: ${meetPin.label}`
    if (selected) return selected.name
    return `Explore CMRIT Campus (${locations.length} places)`
  }, [route, selected, meetPin, meetPinSelected])

  const panelBody = (
    <>
      <div className="panel-tabs" role="tablist" aria-label="Navigation views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'explore'}
          className={`panel-tab ${activeTab === 'explore' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('explore')}
        >
          <MapPin size={15} aria-hidden="true" />
          <span>{meetPinSelected ? 'Meet-Up' : selected ? 'Place' : 'Directory'}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'directions'}
          className={`panel-tab ${activeTab === 'directions' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('directions')}
        >
          <Navigation size={15} aria-hidden="true" />
          <span>Directions</span>
          {route?.success && !route.sameLocation && (
            <span className="panel-tab__dot" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'issues'}
          className={`panel-tab ${activeTab === 'issues' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('issues')}
        >
          <Flag size={14} aria-hidden="true" />
          <span>Issues</span>
          {openIssuesCount > 0 && (
            <span className="panel-tab__count">{openIssuesCount}</span>
          )}
        </button>
      </div>

      <div className="panel-scroll">
        {activeTab === 'explore' ? (
          meetPinSelected && meetPin ? (
            <MeetPinPanel
              meetPin={meetPin}
              onLabelChange={(label) => setMeetPin((prev) => (prev ? { ...prev, label } : prev))}
              onSetAsDestination={() => handleSetTo(MEET_PIN_ID)}
              onSetAsStart={() => handleSetFrom(MEET_PIN_ID)}
              onReportIssueHere={handleReportMeetPinIssue}
              onRemove={handleRemoveMeetPin}
              onBack={() => setMeetPinSelected(false)}
            />
          ) : selected ? (
            <LocationDetails
              location={selected}
              officeHint={officeHint}
              hiddenByFilter={!selectedVisible}
              onClearFilters={clearFilters}
              onBack={() => {
                setSelectedId(null)
                setOfficeHint(null)
              }}
              onSetFrom={handleSetFrom}
              onSetTo={handleSetTo}
              onReportIssue={handleReportLocationIssue}
            />
          ) : (
            <SearchDirectory
              categories={categories}
              activeCategory={categoryId}
              onCategoryChange={setCategoryId}
              query={query}
              onQueryChange={setQuery}
              counts={counts}
              filteredLocations={visibleLocations}
              allLocations={locations}
              selectedId={selectedId}
              onSelectLocation={selectLocation}
              onSelectOffice={handleSelectOffice}
              onClearFilters={clearFilters}
            />
          )
        ) : activeTab === 'directions' ? (
          <NavigationPanel
            locations={locations}
            meetPin={meetPin}
            fromId={fromId}
            waypointIds={waypointIds}
            toId={toId}
            route={route}
            activeStepIndex={activeStepIndex}
            isLiveWalking={Boolean(walkProgress)}
            onStepSelect={walkProgress ? null : setPreviewStepIndex}
            onFromChange={handleFromChange}
            onAddWaypoint={handleAddWaypoint}
            onWaypointChange={handleWaypointChange}
            onRemoveWaypoint={handleRemoveWaypoint}
            onToChange={handleToChange}
            onSwap={handleSwapRoute}
            onClear={handleClearRoute}
            onReturnToMap={handleReturnToMap}
            canUseMyLocation={canUseMyLocation}
            myLocationLabel={myLocationLabel}
            myLocationReason={myLocationReason}
            onEnableLocation={
              fromId === MY_LOCATION_ID && (geo.status === 'idle' || geo.status === 'denied' || geo.status === 'unavailable')
                ? geo.openPermissionPrompt
                : null
            }
          />
        ) : (
          <IssuesPanel
            locations={locations}
            issues={issues}
            loading={issuesLoading}
            error={issuesError}
            backendMode={backendMode}
            draftSpot={draftIssueSpot}
            preferredSubTab={issuesPreferredSubTab}
            onClearDraftSpot={() => setDraftIssueSpot(null)}
            onFocusMapSpot={handleFocusIssueOnMap}
            onRefresh={loadIssuesData}
            onIssueCreated={(created) =>
              setIssues((prev) =>
                prev.some((i) => i.id === created.id) ? prev : [created, ...prev],
              )
            }
            onIssueUpdated={(updated) =>
              setIssues((prev) => prev.map((i) => (i.id === updated.id ? updated : i)))
            }
            onIssueDeleted={(id) =>
              setIssues((prev) => prev.filter((i) => i.id !== id))
            }
            adminSession={adminSession}
            onAdminSessionChange={setAdminSession}
          />
        )}
      </div>
    </>
  )

  return (
    <div className="app-shell">
      {/* Midnight-Blue Top Header */}
      <header className="topbar">
        <div className="brand">
          <div className="brand__crest" aria-hidden="true">
            <span>CMRIT</span>
          </div>
          <div className="brand__titles">
            <h1>Campus Wayfinder</h1>
            <p>CMR Institute of Technology</p>
          </div>
        </div>

        <div className="topbar__actions">
          {route?.success && !route.sameLocation && (
            <div className="route-chip" role="status">
              <Compass size={14} aria-hidden="true" />
              <span className="route-chip__text">
                {route.summary.distanceText} · {route.summary.timeText}
              </span>
              <button
                type="button"
                className="route-chip__clear"
                onClick={handleClearRoute}
                aria-label="Clear active route"
                title="Clear route"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
          )}

          <button
            type="button"
            className="topbar__go-btn"
            onClick={handleGoClick}
            aria-label="Go: open walking directions starting from your live location"
            title="Start directions from My location"
          >
            <Navigation size={15} aria-hidden="true" />
            <span>Go</span>
          </button>

          <button
            type="button"
            className="topbar__info-btn"
            onClick={() => setNotesOpen(true)}
            aria-label="Open map reference and calibration notes"
          >
            <Info size={16} aria-hidden="true" />
            <span>Map Notes</span>
          </button>
        </div>
      </header>

      {/* Main Map Workspace */}
      <main className="workspace">
        <CampusMap
          ref={mapRef}
          locations={visibleLocations}
          allLocations={locations}
          selectedId={selectedVisible ? selectedId : selected ? selected.id : null}
          onSelect={selectLocation}
          route={route}
          activeStepIndex={activeStepIndex}
          fromId={effectiveFromId}
          waypointIds={resolvedWaypointIds}
          toId={effectiveToId}
          geoStatus={geo.status}
          geoCoords={geo.coords}
          onToggleLocation={handleToggleLocation}
          meetPin={meetPin}
          meetPinSelected={meetPinSelected}
          onDropMeetPin={handleDropMeetPin}
          onSelectMeetPin={handleSelectMeetPin}
          headingUp={headingUp && geo.status === 'active'}
          effectiveHeading={compass.effectiveHeading}
          headingRotation={compass.headingRotation}
          onToggleHeadingUp={handleToggleHeadingUp}
          onDisableHeadingUp={() => setHeadingUp(false)}
          mapTheme={mapTheme}
          onToggleTheme={() => setMapTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          legendOpen={legendOpen}
          onToggleLegend={() => setLegendOpen((o) => !o)}
          alertIssues={alertIssues}
          onSelectAlertIssue={handleSelectAlertIssue}
        />

        {/* Desktop Floating Search, Place & Directions Card */}
        <aside
          className={`desktop-panel ${desktopPanelOpen ? 'is-open' : 'is-collapsed'}`}
          aria-label="Campus search and directions panel"
        >
          {desktopPanelOpen && <div className="desktop-panel__card">{panelBody}</div>}

          <button
            type="button"
            className="desktop-panel__toggle"
            onClick={() => setDesktopPanelOpen((v) => !v)}
            aria-expanded={desktopPanelOpen}
            aria-label={desktopPanelOpen ? 'Collapse navigation panel' : 'Expand navigation panel'}
            title={desktopPanelOpen ? 'Collapse panel' : 'Open directory & directions'}
          >
            {desktopPanelOpen ? (
              <ChevronLeft size={16} aria-hidden="true" />
            ) : (
              <ChevronRight size={16} aria-hidden="true" />
            )}
          </button>
        </aside>

        {/* Top Map HUD: Active Walk Next-Turn Banner & Live Location Status */}
        <div className="geo-banner-slot">
          <ActiveWalkBanner
            route={route}
            destinationOffice={destinationOffice}
            activeStepIndex={activeStepIndex}
            walkProgress={walkProgress}
            onPrevStep={() => setPreviewStepIndex((i) => Math.max(0, i - 1))}
            onNextStep={() =>
              setPreviewStepIndex((i) => Math.min((route?.steps?.length ?? 1) - 1, i + 1))
            }
            onOpenSteps={handleOpenSteps}
          />
          <LocationBanner
            status={geo.status}
            coords={geo.coords}
            errorMessage={geo.errorMessage}
            onAllow={geo.startTracking}
            onCancelPrompt={geo.dismissPrompt}
            onStop={() => {
              setHeadingUp(false)
              geo.stopTracking()
            }}
            onRetry={geo.startTracking}
          />
        </div>

        {/* Mobile Draggable Bottom Sheet */}
        <BottomSheet
          snap={mobileSnap}
          onSnapChange={setMobileSnap}
          peekLabel={peekLabel}
          peekActionLabel={route?.success && !route.sameLocation ? 'Steps' : 'Open'}
        >
          {panelBody}
        </BottomSheet>
      </main>

      <ReferenceNotesModal open={notesOpen} onClose={() => setNotesOpen(false)} />
    </div>
  )
}
