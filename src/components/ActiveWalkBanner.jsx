import {
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Footprints,
  ListOrdered,
  RotateCcw,
} from 'lucide-react'

function TurnGlyph({ turnType, arrived }) {
  if (arrived) return <CheckCircle2 size={20} aria-hidden="true" />
  if (turnType === 'left') return <CornerUpLeft size={20} aria-hidden="true" />
  if (turnType === 'right') return <CornerUpRight size={20} aria-hidden="true" />
  if (turnType === 'uturn') return <RotateCcw size={18} aria-hidden="true" />
  if (turnType === 'arrive') return <Flag size={18} aria-hidden="true" />
  if (turnType === 'start') return <Footprints size={18} aria-hidden="true" />
  return <ArrowUp size={20} aria-hidden="true" />
}

export default function ActiveWalkBanner({
  route,
  destinationOffice = null,
  activeStepIndex = 0,
  walkProgress = null,
  onPrevStep,
  onNextStep,
  onOpenSteps,
}) {
  if (!route?.success || route.sameLocation || !route.steps?.length) return null

  const totalSteps = route.steps.length
  const safeIndex = Math.min(Math.max(0, activeStepIndex), totalSteps - 1)
  const currentStep = route.steps[safeIndex]
  const isLive = Boolean(walkProgress)
  const arrived = Boolean(walkProgress?.arrived)

  const stepDistanceText = walkProgress
    ? `~${walkProgress.metersToNextTurn} m`
    : `~${currentStep.meters} m`

  const remainingText = walkProgress
    ? `~${walkProgress.remainingMeters} m · ~${walkProgress.remainingMinutes} min left`
    : `${route.summary.distanceText} · ${route.summary.timeText} total`

  return (
    <div
      className={`walk-banner ${arrived ? 'is-arrived' : ''}`}
      role="region"
      aria-label="Active walk next turn"
      aria-live="polite"
    >
      <div className="walk-banner__icon">
        <TurnGlyph turnType={currentStep.turnType} arrived={arrived} />
      </div>

      <div className="walk-banner__body">
        <div className="walk-banner__meta">
          <span className="walk-banner__step">
            Step {safeIndex + 1} of {totalSteps}
          </span>
          <span className={`walk-banner__mode ${isLive ? 'is-live' : ''}`}>
            {arrived ? 'Arrived' : isLive ? 'Live GPS' : 'Route preview'}
          </span>
          <span className="walk-banner__rem">{remainingText}</span>
        </div>

        <p className="walk-banner__instruction">
          {arrived
            ? destinationOffice
              ? `Arrived at ${route.endLocation.label} — ${destinationOffice.guidance}`
              : `You have arrived near ${route.endLocation.label}.`
            : `${currentStep.instruction} · ${stepDistanceText}`}
        </p>

        {destinationOffice && !arrived && (
          <p className="walk-banner__subhint">
            Inside {destinationOffice.blockName}: {destinationOffice.name} ({destinationOffice.floorCode})
          </p>
        )}

        {walkProgress?.isOffRoute && !arrived && (
          <p className="walk-banner__offroute">
            You are ~{walkProgress.offRouteMeters} m off the mapped walkway.
          </p>
        )}
      </div>

      <div className="walk-banner__controls">
        {!isLive && totalSteps > 1 && (
          <div className="walk-banner__pager" role="group" aria-label="Step through route">
            <button
              type="button"
              className="walk-banner__btn"
              onClick={onPrevStep}
              disabled={safeIndex === 0}
              aria-label="Previous route step"
            >
              <ChevronLeft size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="walk-banner__btn"
              onClick={onNextStep}
              disabled={safeIndex === totalSteps - 1}
              aria-label="Next route step"
            >
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        )}

        <button
          type="button"
          className="walk-banner__steps-btn"
          onClick={onOpenSteps}
          aria-label="View all route steps"
          title="All route steps"
        >
          <ListOrdered size={14} aria-hidden="true" />
          <span>Steps</span>
        </button>
      </div>
    </div>
  )
}
