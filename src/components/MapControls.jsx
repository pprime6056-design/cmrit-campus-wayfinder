import {
  Compass,
  LocateFixed,
  LocateOff,
  Maximize2,
  Moon,
  Layers,
  RotateCcw,
  RotateCw,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'

export default function MapControls({
  scale,
  onZoomIn,
  onZoomOut,
  onRotateLeft,
  onRotateRight,
  onFitCampus,
  canZoomIn,
  canZoomOut,
  locationStatus,
  onToggleLocation,
  headingUp = false,
  onToggleHeadingUp,
  mapTheme,
  onToggleTheme,
  legendOpen,
  onToggleLegend,
}) {
  const isLocating = locationStatus === 'requesting'
  const isTracking = locationStatus === 'active'

  return (
    <div className="map-controls-stack">
      <div className="map-control-group" role="group" aria-label="Map zoom, rotation, and framing">
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={onZoomIn}
          disabled={!canZoomIn}
          aria-label="Zoom in"
          title="Zoom in (+)"
        >
          <ZoomIn size={18} aria-hidden="true" />
        </button>
        <span className="map-ctrl-scale" aria-live="polite">
          {Math.round(scale * 100)}%
        </span>
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={onZoomOut}
          disabled={!canZoomOut}
          aria-label="Zoom out"
          title="Zoom out (-)"
        >
          <ZoomOut size={18} aria-hidden="true" />
        </button>
        <div className="map-ctrl-divider" aria-hidden="true" />
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={onRotateLeft}
          aria-label="Rotate map counter-clockwise"
          title="Rotate left (Q or Alt+Drag)"
        >
          <RotateCcw size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={onRotateRight}
          aria-label="Rotate map clockwise"
          title="Rotate right (E or Alt+Drag)"
        >
          <RotateCw size={16} aria-hidden="true" />
        </button>
        <div className="map-ctrl-divider" aria-hidden="true" />
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={onFitCampus}
          aria-label="Reset orientation and fit campus in view"
          title="Fit campus & reset north (F)"
        >
          <Maximize2 size={17} aria-hidden="true" />
        </button>
      </div>

      <div className="map-control-group" role="group" aria-label="Location and map display">
        <button
          type="button"
          className={`map-ctrl-btn map-ctrl-btn--locate ${isTracking ? 'is-active' : ''} ${
            isLocating ? 'is-pulse' : ''
          }`}
          onClick={onToggleLocation}
          aria-pressed={isTracking}
          aria-label={isTracking ? 'Stop sharing live location' : 'Show my location on map'}
          title={isTracking ? 'Stop location sharing' : 'Show my location'}
        >
          {isTracking ? <LocateOff size={18} aria-hidden="true" /> : <LocateFixed size={18} aria-hidden="true" />}
        </button>

        <button
          type="button"
          className={`map-ctrl-btn map-ctrl-btn--heading ${headingUp ? 'is-active' : ''}`}
          onClick={onToggleHeadingUp}
          aria-pressed={headingUp}
          aria-label={headingUp ? 'Switch to North-Up mode' : 'Auto-rotate map to walking direction (Heading-Up)'}
          title={headingUp ? 'Heading-Up active (tap for North-Up)' : 'Heading-Up mode (rotate with walking direction)'}
        >
          <Compass size={17} aria-hidden="true" />
        </button>

        <button
          type="button"
          className={`map-ctrl-btn ${legendOpen ? 'is-active' : ''}`}
          onClick={onToggleLegend}
          aria-expanded={legendOpen}
          aria-label={legendOpen ? 'Hide map legend' : 'Show map legend'}
          title="Map legend"
        >
          <Layers size={18} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="map-ctrl-btn"
          onClick={onToggleTheme}
          aria-label={`Switch to ${mapTheme === 'light' ? 'dark' : 'light'} map theme`}
          title={mapTheme === 'light' ? 'Dark map theme' : 'Light map theme'}
        >
          {mapTheme === 'light' ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}
        </button>
      </div>
    </div>
  )
}
