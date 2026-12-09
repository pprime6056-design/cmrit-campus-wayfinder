import { useRef } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

/**
 * Draggable & accessible mobile bottom sheet with 3 snap states: 'peek' | 'half' | 'expanded'.
 */
export default function BottomSheet({ snap, onSnapChange, peekLabel, peekActionLabel = 'Open', children }) {
  const dragRef = useRef(null)

  function cycleSnap() {
    if (snap === 'peek') onSnapChange('half')
    else if (snap === 'half') onSnapChange('expanded')
    else onSnapChange('peek')
  }

  function handlePointerDown(e) {
    if (e.target.closest('button.sheet-snap-btn')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { y: e.clientY, startSnap: snap }
  }

  function handlePointerUp(e) {
    const start = dragRef.current
    if (!start) return
    dragRef.current = null
    const dy = e.clientY - start.y
    if (Math.abs(dy) < 28) return

    if (dy < -28) {
      onSnapChange(start.startSnap === 'peek' ? 'half' : 'expanded')
    } else if (dy > 28) {
      onSnapChange(start.startSnap === 'expanded' ? 'half' : 'peek')
    }
  }

  return (
    <section
      className={`mobile-sheet mobile-sheet--${snap}`}
      aria-label="Campus directory and directions"
    >
      <div
        className="mobile-sheet__handle-bar"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        <div className="mobile-sheet__pill" aria-hidden="true" />
        <div className="mobile-sheet__bar-row">
          <span className="mobile-sheet__peek-title">{peekLabel}</span>
          <button
            type="button"
            className="sheet-snap-btn"
            onClick={cycleSnap}
            aria-label={snap === 'expanded' ? 'Collapse panel to show map' : 'Expand panel'}
          >
            {snap === 'expanded' ? (
              <>
                <span>Show map</span>
                <ChevronDown size={15} aria-hidden="true" />
              </>
            ) : (
              <>
                <span>{snap === 'peek' ? peekActionLabel : 'Expand'}</span>
                <ChevronUp size={15} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mobile-sheet__content">{children}</div>
    </section>
  )
}
