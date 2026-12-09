import {
  ArrowUpDown,
  Car,
  Clock,
  Compass,
  DoorOpen,
  Footprints,
  Info,
  LocateFixed,
  Map as MapIcon,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react'
import { getSelectedOffice } from '../data/buildingDirectory'
import LocationSearchSelect from './LocationSearchSelect'

export const MY_LOCATION_ID = '__my_location__'
const MAX_WAYPOINTS = 3

const ARRIVAL_PRESETS = [
  { id: 'east-gate', label: 'Entered via East Gate', kind: 'gate' },
  { id: 'back-gate', label: 'Entered via Back Gate', kind: 'gate' },
  { id: 'two-wheeler-parking', label: 'Parked at 2W Parking', kind: 'parking' },
  { id: 'four-wheeler-parking', label: 'Parked at 4W Parking', kind: 'parking' },
]

export default function NavigationPanel({
  locations = [],
  meetPin = null,
  fromId = '',
  waypointIds = [],
  toId = '',
  route = null,
  activeStepIndex = 0,
  isLiveWalking = false,
  onStepSelect = null,
  onFromChange,
  onAddWaypoint,
  onWaypointChange,
  onRemoveWaypoint,
  onToChange,
  onSwap,
  onClear,
  onReturnToMap,
  canUseMyLocation = false,
  myLocationLabel = 'Live location (near walkway)',
  myLocationReason = '',
  onEnableLocation = null,
}) {
  const hasRoute = Boolean(route && route.success && !route.sameLocation)
  const isSame = Boolean(route && route.sameLocation)
  const isUnreachable = Boolean(route && !route.success && route.unreachable)
  const canAddStop = waypointIds.length < MAX_WAYPOINTS
  const destOffice = getSelectedOffice(toId)
  const startOffice = getSelectedOffice(fromId)

  return (
    <div className="nav-panel" aria-label="Walking directions">
      <div className="nav-panel__top">
        <h2 className="nav-panel__heading">Walking Directions</h2>
        <div className="nav-panel__top-actions">
          {(fromId || toId || waypointIds.length > 0) && (
            <button
              type="button"
              className="text-link"
              onClick={onClear}
              aria-label="Clear start, stops, and destination"
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
          {onReturnToMap && (
            <button
              type="button"
              className="btn-return-map"
              onClick={onReturnToMap}
            >
              <MapIcon size={14} aria-hidden="true" />
              <span>Map</span>
            </button>
          )}
        </div>
      </div>

      {/* One-Tap Visitor Arrival Presets */}
      <div className="arrival-presets" role="group" aria-label="Quick arrival starting points">
        <span className="arrival-presets__label">Quick start</span>
        <div className="arrival-presets__row">
          <button
            type="button"
            className={`arrival-chip ${fromId === MY_LOCATION_ID ? 'is-active' : ''}`}
            aria-pressed={fromId === MY_LOCATION_ID}
            onClick={() => onFromChange(MY_LOCATION_ID)}
          >
            <LocateFixed size={12} aria-hidden="true" />
            <span>{canUseMyLocation ? 'Live location (Active)' : 'Use Live location'}</span>
          </button>
          {ARRIVAL_PRESETS.map((preset) => {
            const active = fromId === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                className={`arrival-chip ${active ? 'is-active' : ''}`}
                aria-pressed={active}
                onClick={() => onFromChange(preset.id)}
              >
                {preset.kind === 'parking' ? (
                  <Car size={12} aria-hidden="true" />
                ) : (
                  <DoorOpen size={12} aria-hidden="true" />
                )}
                <span>{preset.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="nav-form">
        {/* Start Field */}
        <div className="nav-field">
          <span className="nav-badge nav-badge--start" aria-hidden="true">A</span>
          <div className="nav-field__body">
            <label htmlFor="nav-from-select" className="nav-field__label">
              Start
            </label>
            <LocationSearchSelect
              id="nav-from-select"
              label="Start"
              value={fromId || ''}
              onChange={onFromChange}
              placeholder="Search or select start..."
              locations={locations}
              meetPin={meetPin}
              liveLocationOption={{ id: MY_LOCATION_ID, label: myLocationLabel }}
            />
          </div>
        </div>

        {/* Intermediate Multi-Stop Waypoints */}
        {waypointIds.map((wpId, idx) => (
          <div key={`stop-${idx}`} className="nav-field nav-field--stop">
            <span className="nav-badge nav-badge--stop" aria-hidden="true">
              {idx + 1}
            </span>
            <div className="nav-field__body">
              <label htmlFor={`nav-stop-${idx}`} className="nav-field__label">
                Stop {idx + 1}
              </label>
              <div className="nav-field__select-row">
                <LocationSearchSelect
                  id={`nav-stop-${idx}`}
                  label={`Stop ${idx + 1}`}
                  value={wpId || ''}
                  onChange={(next) => onWaypointChange(idx, next)}
                  placeholder="Search intermediate stop..."
                  locations={locations}
                  meetPin={meetPin}
                />
                <button
                  type="button"
                  className="nav-remove-stop-btn"
                  onClick={() => onRemoveWaypoint(idx)}
                  aria-label={`Remove stop ${idx + 1}`}
                  title="Remove stop"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}

        {/* Add Stop & Swap Row */}
        <div className="nav-swap-row">
          <button
            type="button"
            className="nav-add-stop-btn"
            onClick={onAddWaypoint}
            disabled={!canAddStop}
            title={canAddStop ? 'Add an intermediate stop' : 'Up to 3 intermediate stops'}
          >
            <Plus size={13} aria-hidden="true" />
            <span>{waypointIds.length === 0 ? 'Add stop' : `Add stop (${waypointIds.length}/${MAX_WAYPOINTS})`}</span>
          </button>

          <button
            type="button"
            className="nav-swap-btn"
            onClick={onSwap}
            disabled={!fromId && !toId}
            aria-label="Reverse trip order"
            title="Reverse route"
          >
            <ArrowUpDown size={14} aria-hidden="true" />
          </button>
        </div>

        {/* Final Destination Field */}
        <div className="nav-field">
          <span className="nav-badge nav-badge--dest" aria-hidden="true">B</span>
          <div className="nav-field__body">
            <label htmlFor="nav-to-select" className="nav-field__label">
              Destination
            </label>
            <LocationSearchSelect
              id="nav-to-select"
              label="Destination"
              value={toId || ''}
              onChange={onToChange}
              placeholder="Search or select destination..."
              locations={locations}
              meetPin={meetPin}
            />
          </div>
        </div>
      </div>

      {myLocationReason && (
        <div className="nav-note" role="note">
          <Info size={14} aria-hidden="true" />
          <div className="nav-note__body">
            <p>{myLocationReason}</p>
            {onEnableLocation && (
              <button type="button" className="text-link" onClick={onEnableLocation}>
                Enable live location
              </button>
            )}
          </div>
        </div>
      )}

      {!fromId && !toId && (
        <div className="empty-state">
          <p className="empty-state__title">Plan a campus walk</p>
          <p className="empty-state__desc">
            Pick an arrival gate/parking shortcut or chain multiple stops along the mapped blue walking paths.
          </p>
        </div>
      )}

      {((fromId && !toId) || (!fromId && toId)) && (
        <div className="nav-note" role="status">
          <Info size={14} aria-hidden="true" />
          <p>{!fromId ? 'Choose a starting point or arrival preset above.' : 'Choose a destination above.'}</p>
        </div>
      )}

      {isSame && (
        <div className="nav-note" role="status">
          <Info size={14} aria-hidden="true" />
          <p>Start and destination are the same place — you are already there.</p>
        </div>
      )}

      {isUnreachable && (
        <div className="review-callout" role="alert">
          <Info size={15} aria-hidden="true" />
          <div>
            <strong>Directions unavailable</strong>
            <p>{route.error}</p>
          </div>
        </div>
      )}

      {hasRoute && (
        <div className="nav-results">
          {startOffice && (
            <div className="nav-note" role="note">
              <Compass size={14} aria-hidden="true" />
              <p>
                Starting from <strong>{startOffice.name}</strong> ({startOffice.blockName}) — route begins at {startOffice.blockName}.
              </p>
            </div>
          )}

          {destOffice && (
            <div className="office-hint-callout" role="status">
              <Compass size={15} aria-hidden="true" />
              <div>
                <strong>
                  Destination inside {destOffice.blockName}: {destOffice.name}
                </strong>
                <p>{destOffice.guidance}</p>
              </div>
            </div>
          )}

          <div className="nav-summary">
            <div className="nav-metric">
              <span className="nav-metric__label">
                <Footprints size={13} aria-hidden="true" />
                Est. distance
              </span>
              <strong className="nav-metric__value">{route.summary.distanceText}</strong>
              <span className="nav-metric__sub">
                {route.isMultiStop ? `${route.summary.stopCount} stops total` : 'from 20 m ref. scale'}
              </span>
            </div>
            <div className="nav-metric">
              <span className="nav-metric__label">
                <Clock size={13} aria-hidden="true" />
                Walking time
              </span>
              <strong className="nav-metric__value">{route.summary.timeText}</strong>
              <span className="nav-metric__sub">{route.summary.stepCount} path steps</span>
            </div>
          </div>

          <ol className="step-list" aria-label="Turn-by-turn walking steps">
            {route.steps.map((step, idx) => {
              const isCurrent = idx === activeStepIndex
              const isDone = isLiveWalking && idx < activeStepIndex
              const prevLeg = idx > 0 ? route.steps[idx - 1].legIndex : null
              const showLegHeader = route.isMultiStop && step.legLabel && step.legIndex !== prevLeg
              return (
                <li
                  key={step.stepNumber}
                  className={`step-item ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  onClick={onStepSelect ? () => onStepSelect(idx) : undefined}
                >
                  <span className="step-item__num" aria-hidden="true">
                    {step.stepNumber}
                  </span>
                  <div className="step-item__body">
                    {showLegHeader && (
                      <span className="step-item__leg">{step.legLabel}</span>
                    )}
                    <p className="step-item__text">{step.instruction}</p>
                    <span className="step-item__meta">
                      {step.label} · ~{step.meters} m{isCurrent ? ' · Current step' : ''}
                    </span>
                  </div>
                </li>
              )
            })}
          </ol>

          {onReturnToMap && (
            <button type="button" className="btn btn--primary btn--full" onClick={onReturnToMap}>
              <MapIcon size={15} aria-hidden="true" />
              <span>Return to map</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
