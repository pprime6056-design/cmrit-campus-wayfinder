import { useMemo, useState } from 'react'
import { AlertCircle, Building, Search, X } from 'lucide-react'
import { searchOffices } from '../data/buildingDirectory'
import { categoryLabel } from '../data/categories'
import CategoryIcon from './CategoryIcon'

export default function SearchDirectory({
  categories,
  activeCategory,
  onCategoryChange,
  query,
  onQueryChange,
  counts,
  filteredLocations,
  allLocations,
  selectedId,
  onSelectLocation,
  onSelectOffice,
  onClearFilters,
}) {
  const [searchFocused, setSearchFocused] = useState(false)
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1)

  const trimmed = query.trim().toLowerCase()
  const matchingOffices = useMemo(() => searchOffices(query), [query])

  const suggestions = useMemo(() => {
    if (!trimmed || !searchFocused) return []
    const placeHits = allLocations
      .filter((loc) => {
        const hay = `${loc.name} ${loc.shortLabel} ${categoryLabel(loc.category)} ${loc.keywords.join(' ')}`.toLowerCase()
        return hay.includes(trimmed)
      })
      .map((loc) => ({ kind: 'place', id: loc.id, title: loc.name, sub: categoryLabel(loc.category), category: loc.category, payload: loc.id }))

    const officeHits = matchingOffices.map((off) => ({
      kind: 'office',
      id: off.id,
      title: off.name,
      sub: `${off.blockName} · ${off.floorCode}`,
      category: 'academic',
      payload: off,
    }))

    return [...officeHits, ...placeHits].slice(0, 6)
  }, [trimmed, searchFocused, allLocations, matchingOffices])

  function handleSuggestionPick(item) {
    setSearchFocused(false)
    setActiveSuggestionIdx(-1)
    if (item.kind === 'office') {
      onSelectOffice?.(item.payload)
    } else {
      onSelectLocation(item.payload)
    }
  }

  function handleKeyDown(e) {
    if (!suggestions.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveSuggestionIdx((i) => (i + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveSuggestionIdx((i) => (i <= 0 ? suggestions.length - 1 : i - 1))
    } else if (e.key === 'Enter' && activeSuggestionIdx >= 0) {
      e.preventDefault()
      handleSuggestionPick(suggestions[activeSuggestionIdx])
    } else if (e.key === 'Escape') {
      setSearchFocused(false)
    }
  }

  const showOfficeResults =
    trimmed.length > 0 && (activeCategory === 'all' || activeCategory === 'academic')

  return (
    <div className="directory">
      {/* Search Input + Live Suggestions */}
      <div className="search-box">
        <Search size={16} className="search-box__icon" aria-hidden="true" />
        <label htmlFor="campus-search-input" className="sr-only">
          Search CMRIT blocks, offices, library, labs, canteen, or parking
        </label>
        <input
          id="campus-search-input"
          type="search"
          className="search-box__input"
          placeholder="Search blocks, library, principal, labs, canteen..."
          value={query}
          onChange={(e) => {
            onQueryChange(e.target.value)
            setActiveSuggestionIdx(-1)
          }}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => window.setTimeout(() => setSearchFocused(false), 140)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          role="combobox"
          aria-expanded={suggestions.length > 0}
          aria-controls="search-suggestions-list"
          aria-autocomplete="list"
        />
        {query && (
          <button
            type="button"
            className="search-box__clear"
            onClick={() => onQueryChange('')}
            aria-label="Clear search text"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}

        {suggestions.length > 0 && (
          <ul
            id="search-suggestions-list"
            className="search-suggestions"
            role="listbox"
            aria-label="Search suggestions"
          >
            {suggestions.map((item, idx) => (
              <li key={item.id} role="option" aria-selected={idx === activeSuggestionIdx}>
                <button
                  type="button"
                  className={`search-suggestion ${idx === activeSuggestionIdx ? 'is-highlighted' : ''}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSuggestionPick(item)}
                >
                  <span className="search-suggestion__icon">
                    {item.kind === 'office' ? (
                      <Building size={14} aria-hidden="true" />
                    ) : (
                      <CategoryIcon categoryId={item.category} size={14} aria-hidden="true" />
                    )}
                  </span>
                  <span className="search-suggestion__text">
                    <strong>{item.title}</strong>
                    <small>{item.sub}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="category-pills" role="group" aria-label="Filter places by category">
        {categories.map((cat) => {
          const active = cat.id === activeCategory
          return (
            <button
              key={cat.id}
              type="button"
              className={`category-pill ${active ? 'is-active' : ''}`}
              aria-pressed={active}
              onClick={() => onCategoryChange(cat.id)}
            >
              <CategoryIcon categoryId={cat.id} size={13} aria-hidden="true" />
              <span>{cat.label}</span>
              <span className="category-pill__count">{counts[cat.id] ?? 0}</span>
            </button>
          )
        })}
      </div>

      {/* Matching Offices, Labs & Departments inside A/B Blocks */}
      {showOfficeResults && matchingOffices.length > 0 && (
        <div className="directory-list-wrap">
          <div className="directory-list__meta">
            <span>Offices, Labs &amp; Venues ({matchingOffices.length})</span>
          </div>
          <ul className="place-list" aria-label="Matching offices and rooms">
            {matchingOffices.map((off) => (
              <li key={off.id}>
                <button
                  type="button"
                  className="place-card place-card--office"
                  onClick={() => onSelectOffice?.(off)}
                >
                  <span className="place-card__icon place-card__icon--office">
                    <Building size={16} aria-hidden="true" />
                  </span>
                  <span className="place-card__body">
                    <span className="place-card__top">
                      <strong>{off.name}</strong>
                    </span>
                    <span className="place-card__sub">
                      {off.blockName} · {off.floorCode} — {off.guidance}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Campus Places List */}
      <div className="directory-list-wrap">
        <div className="directory-list__meta">
          <span>
            {filteredLocations.length} {filteredLocations.length === 1 ? 'place' : 'places'}
          </span>
          {(activeCategory !== 'all' || query) && (
            <button type="button" className="text-link" onClick={onClearFilters}>
              Reset filter
            </button>
          )}
        </div>

        {filteredLocations.length === 0 && (!showOfficeResults || matchingOffices.length === 0) ? (
          <div className="empty-state">
            <p className="empty-state__title">No matching campus places</p>
            <p className="empty-state__desc">
              Try searching for a block (A–E), Library, Dwani Auditorium, Principal Office, labs, canteen, or parking.
            </p>
            <button type="button" className="btn btn--secondary" onClick={onClearFilters}>
              Show all places
            </button>
          </div>
        ) : (
          <ul className="place-list" aria-label="Campus places directory">
            {filteredLocations.map((loc) => {
              const selected = loc.id === selectedId
              return (
                <li key={loc.id}>
                  <button
                    type="button"
                    className={`place-card ${selected ? 'is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() => onSelectLocation(loc.id)}
                  >
                    <span className={`place-card__icon place-card__icon--${loc.category}`}>
                      <CategoryIcon categoryId={loc.category} size={16} aria-hidden="true" />
                    </span>
                    <span className="place-card__body">
                      <span className="place-card__top">
                        <strong>{loc.name}</strong>
                        {loc.uncertainNote && (
                          <span className="review-dot" title="Contains detail marked for confirmation">
                            <AlertCircle size={13} aria-hidden="true" />
                          </span>
                        )}
                      </span>
                      <span className="place-card__sub">{categoryLabel(loc.category)}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
