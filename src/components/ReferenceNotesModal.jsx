import { useEffect } from 'react'
import { AlertTriangle, CheckCircle2, X } from 'lucide-react'
import { MAP_SPACE, UNCERTAIN_ITEMS } from '../data/campusGeometry'
import { GEO_CALIBRATION } from '../data/geoCalibration'
import { getValidControlPoints } from '../utils/geoTransform'

export default function ReferenceNotesModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ref-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-card__header">
          <div>
            <p className="modal-card__eyebrow">Reference &amp; Calibration Notes</p>
            <h2 id="ref-modal-title">CMRIT Map Sources &amp; Review Items</h2>
          </div>
          <button type="button" className="icon-chip-btn" onClick={onClose} aria-label="Close reference notes">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-card__body">
          <div className="ref-summary">
            <CheckCircle2 size={16} aria-hidden="true" />
            <p>
              Campus boundary (red outline) and walkable paths (blue lines) match the annotated satellite image. Building footprints and E Block placement incorporate the architectural site plan. {MAP_SPACE.northNote}
            </p>
          </div>

          <div className="ref-calibration-box">
            <strong>GPS Calibration Status:</strong>{' '}
            <span>
              {getValidControlPoints(GEO_CALIBRATION).length >= 3
                ? `Calibrated with ${getValidControlPoints(GEO_CALIBRATION).length} Ground Control Points.`
                : `GPS-to-map alignment is not yet configured (${getValidControlPoints(GEO_CALIBRATION).length}/3 control points entered in src/data/geoCalibration.js).`}
            </span>
          </div>

          <h3 className="ref-list-heading">Items Marked for Field Confirmation</h3>
          <ul className="ref-list">
            {UNCERTAIN_ITEMS.map((item) => (
              <li key={item.id} className="ref-item">
                <AlertTriangle size={15} aria-hidden="true" />
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
