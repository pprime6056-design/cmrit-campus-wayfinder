import { AlertTriangle, LocateFixed, LocateOff, Loader2, ShieldCheck, X } from 'lucide-react'

export default function LocationBanner({
  status,
  coords,
  errorMessage,
  onAllow,
  onCancelPrompt,
  onStop,
  onRetry,
}) {
  if (status === 'idle') return null

  if (status === 'explaining') {
    return (
      <div className="geo-banner geo-banner--prompt" role="dialog" aria-label="Share your campus location">
        <div className="geo-banner__icon">
          <ShieldCheck size={18} aria-hidden="true" />
        </div>
        <div className="geo-banner__content">
          <strong>Show your live location on the map?</strong>
          <p>
            Your browser location is used only in this session to display your position and accuracy area. Nothing is stored or transmitted.
          </p>
          <div className="geo-banner__actions">
            <button type="button" className="btn btn--primary btn--sm" onClick={onAllow}>
              Allow location
            </button>
            <button type="button" className="btn btn--secondary btn--sm" onClick={onCancelPrompt}>
              Not now
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (status === 'requesting') {
    return (
      <div className="geo-banner geo-banner--loading" role="status" aria-live="polite">
        <Loader2 size={16} className="spin" aria-hidden="true" />
        <span>Requesting browser location permission…</span>
        <button type="button" className="geo-banner__stop" onClick={onStop}>
          Cancel
        </button>
      </div>
    )
  }

  if (status === 'denied' || status === 'unavailable') {
    return (
      <div className="geo-banner geo-banner--error" role="alert">
        <AlertTriangle size={16} aria-hidden="true" />
        <div className="geo-banner__content">
          <strong>{status === 'denied' ? 'Location permission denied' : 'Location unavailable'}</strong>
          <p>{errorMessage}</p>
        </div>
        <button type="button" className="geo-banner__stop" onClick={onRetry}>
          Retry
        </button>
        <button type="button" className="geo-banner__close" onClick={onStop} aria-label="Dismiss location notice">
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    )
  }

  if (status === 'active' && coords) {
    let tone = 'active'
    let title = `Live location active (±${coords.accuracyMeters} m)`
    let detail = 'Outdoor GPS only — accuracy is approximate and not room-level.'

    if (!coords.isCalibrated) {
      tone = 'warning'
      title = `GPS-to-map alignment is not yet configured (GPS ±${coords.accuracyMeters} m)`
      detail =
        'Add 3+ surveyed reference points in src/data/geoCalibration.js to plot your live dot onto the map. Search, place selection, and walking directions remain fully available.'
    } else if (!coords.insideCampus) {
      tone = 'warning'
      title = `Outside mapped campus (±${coords.accuracyMeters} m)`
      detail = 'Showing your position accurately without snapping it onto campus paths.'
    } else if (coords.poorAccuracy) {
      tone = 'warning'
      title = `Approximate GPS (±${coords.accuracyMeters} m)`
      detail = 'Signal accuracy is wide; your actual spot may fall anywhere inside the accuracy ring.'
    }

    return (
      <div className={`geo-banner geo-banner--${tone}`} role="status" aria-live="polite">
        <LocateFixed size={16} aria-hidden="true" />
        <div className="geo-banner__content">
          <strong>{title}</strong>
          <p>{detail}</p>
        </div>
        <button type="button" className="geo-banner__stop" onClick={onStop}>
          <LocateOff size={13} aria-hidden="true" />
          <span>Stop</span>
        </button>
      </div>
    )
  }

  return null
}
