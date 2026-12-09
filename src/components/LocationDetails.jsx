import { useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Compass,
  Copy,
  Flag,
  Layers,
  MapPin,
  Navigation,
  QrCode,
} from 'lucide-react'
import {
  BUILDING_DIRECTORY,
  toOfficeSelectionId,
} from '../data/buildingDirectory'
import { categoryLabel } from '../data/categories'
import CategoryIcon from './CategoryIcon'
import LocationQrCard from './LocationQrCard'

export default function LocationDetails({
  location,
  officeHint = null,
  hiddenByFilter,
  onClearFilters,
  onBack,
  onSetFrom,
  onSetTo,
  onReportIssue,
}) {
  const [qrOpen, setQrOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [selectedFloorState, setSelectedFloorState] = useState({ blockId: '', code: '' })

  if (!location) {
    return (
      <div className="empty-state">
        <p className="empty-state__title">Select a place on the map</p>
        <p className="empty-state__desc">
          Tap any building, sports court, parking zone, or entrance to inspect details and start walking directions.
        </p>
      </div>
    )
  }

  const directory = BUILDING_DIRECTORY[location.id] ?? null
  const activeFloorCode =
    selectedFloorState.blockId === location.id
      ? selectedFloorState.code
      : officeHint?.blockId === location.id
        ? officeHint.floorCode
        : directory?.floors?.[0]?.code ?? ''

  const activeFloor =
    directory?.floors?.find((f) => f.code === activeFloorCode) ?? directory?.floors?.[0] ?? null

  async function handleCopyLink() {
    if (typeof window === 'undefined' || !navigator.clipboard?.writeText) return
    const url = new URL(window.location.href)
    url.search = `?to=${encodeURIComponent(location.id)}&location=${encodeURIComponent(location.id)}`
    try {
      await navigator.clipboard.writeText(url.toString())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Ignore if clipboard unavailable
    }
  }

  return (
    <section className="place-details" aria-live="polite" aria-label={`${location.name} details`}>
      <div className="place-details__nav">
        <button type="button" className="back-btn" onClick={onBack}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>All places</span>
        </button>

        <div className="place-details__tools">
          <button
            type="button"
            className="icon-chip-btn"
            onClick={() => onReportIssue?.(location, activeFloorCode)}
            aria-label={`Report an issue at ${location.name}`}
            title="Report an issue here"
          >
            <Flag size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-chip-btn"
            onClick={handleCopyLink}
            aria-label={copied ? 'Location link copied' : 'Copy location link'}
            title="Copy direct link"
          >
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className={`icon-chip-btn ${qrOpen ? 'is-active' : ''}`}
            onClick={() => setQrOpen((v) => !v)}
            aria-expanded={qrOpen}
            aria-label={qrOpen ? 'Hide QR code' : 'Show QR code'}
            title="QR code"
          >
            <QrCode size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="place-details__header">
        <span className={`place-details__badge place-details__badge--${location.category}`}>
          <CategoryIcon categoryId={location.category} size={14} aria-hidden="true" />
          <span>{categoryLabel(location.category)}</span>
        </span>
        <h2 className="place-details__title">{location.name}</h2>
      </div>

      {officeHint && officeHint.blockId === location.id && (
        <div className="office-hint-callout" role="status">
          <Compass size={16} aria-hidden="true" />
          <div>
            <strong>
              {officeHint.name} · {officeHint.floorCode}
            </strong>
            <p>{officeHint.guidance}</p>
          </div>
        </div>
      )}

      <p className="place-details__summary">{location.summary}</p>

      {location.uncertainNote && (
        <div className="review-callout" role="note">
          <AlertTriangle size={15} aria-hidden="true" />
          <div>
            <strong>Marked for review</strong>
            <p>{location.uncertainNote}</p>
          </div>
        </div>
      )}

      {hiddenByFilter && (
        <div className="info-callout">
          <p>This place is currently outside your active search or category filter.</p>
          <button type="button" className="text-link" onClick={onClearFilters}>
            Show all places
          </button>
        </div>
      )}

      <div className="place-details__actions">
        <button
          type="button"
          className="btn btn--primary"
          onClick={() =>
            onSetTo(
              officeHint && officeHint.blockId === location.id
                ? toOfficeSelectionId(officeHint.id)
                : location.id,
            )
          }
        >
          <Navigation size={15} aria-hidden="true" />
          <span>Directions</span>
        </button>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() =>
            onSetFrom(
              officeHint && officeHint.blockId === location.id
                ? toOfficeSelectionId(officeHint.id)
                : location.id,
            )
          }
        >
          <MapPin size={15} aria-hidden="true" />
          <span>Set as start</span>
        </button>
      </div>

      {/* Floor & Department Guide */}
      {directory ? (
        <div className="floor-guide" aria-label={`${location.name} floor directory`}>
          <div className="floor-guide__head">
            <Layers size={14} aria-hidden="true" />
            <span>Floor &amp; Wing Guide</span>
          </div>
          <p className="floor-guide__note">{directory.note}</p>

          {directory.floors.length > 1 && (
            <div className="floor-tabs" role="tablist" aria-label="Select floor">
              {directory.floors.map((fl) => {
                const active = fl.code === activeFloor?.code
                return (
                  <button
                    key={fl.code}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`floor-tab ${active ? 'is-active' : ''}`}
                    onClick={() => setSelectedFloorState({ blockId: location.id, code: fl.code })}
                  >
                    {fl.code}
                  </button>
                )
              })}
            </div>
          )}

          {activeFloor && (
            <div className="floor-panel" role="tabpanel">
              <h3 className="floor-panel__title">{activeFloor.title}</h3>
              <ul className="floor-item-list">
                {activeFloor.items.map((item) => (
                  <li key={item.name} className="floor-item">
                    <div className="floor-item__top">
                      <strong>{item.name}</strong>
                      <span className="floor-item__side">{item.side}</span>
                    </div>
                    <p>{item.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        location.category === 'academic' && (
          <div className="info-callout" role="note">
            <p>Floor-by-floor department and room details for {location.name} are pending confirmation.</p>
          </div>
        )
      )}

      {qrOpen && <LocationQrCard location={location} />}
    </section>
  )
}
