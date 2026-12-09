import { X } from 'lucide-react'

export default function MapLegend({ open, onClose }) {
  if (!open) return null

  return (
    <aside className="map-legend" aria-label="Map legend">
      <div className="map-legend__header">
        <span className="map-legend__title">Map Legend</span>
        <button
          type="button"
          className="map-legend__close"
          onClick={onClose}
          aria-label="Close legend"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>

      <ul className="map-legend__list">
        <li className="map-legend__item">
          <span className="legend-swatch legend-swatch--boundary" aria-hidden="true" />
          <span>Campus boundary (red outline)</span>
        </li>
        <li className="map-legend__item">
          <span className="legend-swatch legend-swatch--path" aria-hidden="true" />
          <span>Walkable campus path (blue)</span>
        </li>
        <li className="map-legend__item">
          <span className="legend-swatch legend-swatch--route" aria-hidden="true" />
          <span>Active walking route</span>
        </li>
        <li className="map-legend__item">
          <span className="legend-swatch legend-swatch--selected" aria-hidden="true" />
          <span>Selected destination</span>
        </li>
        <li className="map-legend__item">
          <span className="legend-swatch legend-swatch--gps" aria-hidden="true" />
          <span>Live GPS &amp; accuracy ring</span>
        </li>
        <li className="map-legend__item">
          <span className="legend-swatch legend-swatch--meet" aria-hidden="true" />
          <span>Meet-Up pin (hold map to drop)</span>
        </li>
      </ul>
    </aside>
  )
}
