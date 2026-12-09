import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Building2,
  ChevronDown,
  LocateFixed,
  Search,
  Users,
  X,
} from 'lucide-react'
import {
  OFFICE_SEARCH_ITEMS,
  toOfficeSelectionId,
} from '../data/buildingDirectory'
import { categoryLabel } from '../data/categories'
import { MEET_PIN_ID } from '../utils/meetPin'

export default function LocationSearchSelect({
  id,
  label,
  value = '',
  onChange,
  placeholder = 'Search place, lab, office...',
  locations = [],
  meetPin = null,
  liveLocationOption = null,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus()
    })
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.cancelAnimationFrame(raf)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  const selectedText = useMemo(() => {
    if (!value) return ''
    if (liveLocationOption && value === liveLocationOption.id) {
      return liveLocationOption.label
    }
    if (meetPin && value === MEET_PIN_ID) {
      return `Meet-Up Pin: ${meetPin.label}`
    }
    const loc = locations.find((l) => l.id === value)
    if (loc) return loc.name
    if (value.startsWith('office:')) {
      const offId = value.slice(7)
      const off = OFFICE_SEARCH_ITEMS.find((o) => o.id === offId)
      if (off) return `${off.name} (→ ${off.blockName})`
    }
    return ''
  }, [value, liveLocationOption, meetPin, locations])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const matches = (hay) => !needle || hay.toLowerCase().includes(needle)

    const special = []
    if (
      liveLocationOption &&
      matches(`${liveLocationOption.label} live location gps current position`)
    ) {
      special.push({
        id: liveLocationOption.id,
        title: liveLocationOption.label,
        sub: 'GPS · Auto-nearest blue walkway',
        kind: 'live',
      })
    }
    if (meetPin && matches(`meet up pin ${meetPin.label}`)) {
      special.push({
        id: MEET_PIN_ID,
        title: `Meet-Up Pin: ${meetPin.label}`,
        sub: 'Dropped campus meeting spot',
        kind: 'meet',
      })
    }

    const places = locations
      .filter((loc) =>
        matches(
          `${loc.name} ${loc.shortLabel} ${loc.category} ${categoryLabel(loc.category)} ${loc.summary} ${(loc.keywords || []).join(' ')}`,
        ),
      )
      .map((loc) => ({
        id: loc.id,
        title: loc.name,
        sub: categoryLabel(loc.category),
        kind: 'place',
      }))

    const offices = OFFICE_SEARCH_ITEMS.filter((off) =>
      matches(
        `${off.name} ${off.blockName} ${off.floorCode} ${off.guidance} ${(off.keywords || []).join(' ')}`,
      ),
    ).map((off) => ({
      id: toOfficeSelectionId(off.id),
      title: off.name,
      sub: `${off.blockName} · ${off.floorCode}`,
      kind: 'office',
    }))

    return {
      special,
      places,
      offices,
      firstMatch: special[0] || places[0] || offices[0] || null,
      total: special.length + places.length + offices.length,
    }
  }, [query, liveLocationOption, meetPin, locations])

  function handleSelect(nextId) {
    onChange?.(nextId)
    setOpen(false)
    setQuery('')
  }

  function handleSearchKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault()
      setOpen(false)
      setQuery('')
    } else if (e.key === 'Enter' && filtered.firstMatch) {
      e.preventDefault()
      handleSelect(filtered.firstMatch.id)
    }
  }

  function renderOptionButton(opt) {
    const isSelected = value === opt.id
    return (
      <button
        key={opt.id}
        type="button"
        role="option"
        aria-selected={isSelected}
        className={`loc-picker__option ${isSelected ? 'is-selected' : ''}`}
        onClick={() => handleSelect(opt.id)}
      >
        <span className={`loc-picker__icon loc-picker__icon--${opt.kind}`} aria-hidden="true">
          {opt.kind === 'live' ? (
            <LocateFixed size={13} />
          ) : opt.kind === 'meet' ? (
            <Users size={13} />
          ) : (
            <Building2 size={13} />
          )}
        </span>
        <span className="loc-picker__option-text">
          <strong>{opt.title}</strong>
          <small>{opt.sub}</small>
        </span>
      </button>
    )
  }

  return (
    <div ref={rootRef} className={`loc-picker ${open ? 'is-open' : ''}`}>
      <div className="loc-picker__trigger-wrap">
        <button
          id={id}
          type="button"
          className={`loc-picker__trigger ${value ? 'has-value' : ''}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`${label}: ${selectedText || placeholder}`}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className="loc-picker__trigger-text">
            {selectedText || placeholder}
          </span>
          <ChevronDown size={15} className="loc-picker__chevron" aria-hidden="true" />
        </button>

        {value && !open && (
          <button
            type="button"
            className="loc-picker__clear"
            aria-label={`Clear ${label}`}
            title={`Clear ${label}`}
            onClick={(e) => {
              e.stopPropagation()
              onChange?.('')
            }}
          >
            <X size={13} aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div className="loc-picker__dropdown">
          <div className="loc-picker__search-row">
            <Search size={14} className="loc-picker__search-icon" aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              className="loc-picker__input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search block, lab, office, gate..."
              aria-label={`Search ${label}`}
            />
            {query && (
              <button
                type="button"
                className="loc-picker__clear-q"
                aria-label="Clear search"
                onClick={() => setQuery('')}
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="loc-picker__list" role="listbox" aria-label={`${label} options`}>
            {filtered.total === 0 ? (
              <p className="loc-picker__empty">No matching campus locations or labs.</p>
            ) : (
              <>
                {filtered.special.length > 0 && (
                  <div className="loc-picker__group">
                    {filtered.special.map(renderOptionButton)}
                  </div>
                )}
                {filtered.places.length > 0 && (
                  <div className="loc-picker__group">
                    <div className="loc-picker__group-label">Campus Places</div>
                    {filtered.places.map(renderOptionButton)}
                  </div>
                )}
                {filtered.offices.length > 0 && (
                  <div className="loc-picker__group">
                    <div className="loc-picker__group-label">Inside Blocks (Offices, Labs &amp; Venues)</div>
                    {filtered.offices.map(renderOptionButton)}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
