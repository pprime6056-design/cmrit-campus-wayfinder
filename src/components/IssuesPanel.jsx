import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  CloudOff,
  Flag,
  Lock,
  LogOut,
  MapPin,
  RefreshCw,
  Send,
  ShieldCheck,
  ThumbsUp,
  Trash2,
} from 'lucide-react'
import { BUILDING_DIRECTORY } from '../data/buildingDirectory'
import {
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  ISSUE_URGENCIES,
  confirmIssue,
  createIssue,
  deleteIssueByAdmin,
  getConfirmedIssueIds,
  issueCategoryLabel,
  issueStatusLabel,
  issueUrgencyLabel,
  signInAdmin,
  signOutAdmin,
  updateIssueByAdmin,
} from '../services/issueService'

function formatRelativeTime(iso) {
  if (!iso) return ''
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.max(0, Math.round(diffMs / 60000))
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.round(hrs / 24)
  return `${days}d ago`
}

export default function IssuesPanel({
  locations = [],
  issues = [],
  loading = false,
  error = '',
  backendMode = 'preview',
  draftSpot = null,
  preferredSubTab = 'feed',
  onClearDraftSpot,
  onFocusMapSpot,
  onRefresh,
  onIssueCreated,
  onIssueUpdated,
  onIssueDeleted,
  adminSession = null,
  onAdminSessionChange,
}) {
  const [subTabOverride, setSubTabOverride] = useState(null)
  const subTab = draftSpot ? (subTabOverride ?? 'report') : (subTabOverride ?? preferredSubTab)

  // Report form overrides keyed by draftSpot token so opening Report from a different block cleanly resets
  const draftKey = draftSpot
    ? `${draftSpot.locationId || 'pin'}:${draftSpot.mapX ?? ''}:${draftSpot.mapY ?? ''}:${draftSpot.floorLabel || ''}`
    : 'default'

  const [formState, setFormState] = useState({
    key: 'default',
    locationId: draftSpot?.locationId ?? 'd-block',
    floorLabel: draftSpot?.floorLabel ?? '',
    roomOrArea: draftSpot?.roomOrArea ?? '',
    category: 'electrical_av',
    urgency: 'normal',
    title: '',
    description: '',
  })

  const effectiveForm =
    formState.key === draftKey
      ? formState
      : {
          key: draftKey,
          locationId: draftSpot?.locationId ?? '',
          floorLabel: draftSpot?.floorLabel ?? '',
          roomOrArea: draftSpot?.roomOrArea ?? '',
          category: 'electrical_av',
          urgency: 'normal',
          title: '',
          description: '',
        }

  const updateForm = (patch) => {
    setFormState({ ...effectiveForm, key: draftKey, ...patch })
  }

  const [submitting, setSubmitting] = useState(false)
  const [submitFeedback, setSubmitFeedback] = useState({ type: '', text: '' })
  const [confirmedSet, setConfirmedSet] = useState(() => getConfirmedIssueIds())
  const [statusFilter, setStatusFilter] = useState('all')
  const [locationFilter, setLocationFilter] = useState('all')
  const [setupOpen, setSetupOpen] = useState(false)

  // Admin state
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [adminDraftNotes, setAdminDraftNotes] = useState({})
  const [busyIssueId, setBusyIssueId] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState('')
  const [adminMsg, setAdminMsg] = useState('')

  const isCustomPin = Boolean(
    draftSpot && !draftSpot.locationId && Number.isFinite(draftSpot.mapX) && Number.isFinite(draftSpot.mapY),
  )

  const selectedLocation = useMemo(
    () => locations.find((l) => l.id === effectiveForm.locationId) ?? null,
    [locations, effectiveForm.locationId],
  )

  const blockDirectory = effectiveForm.locationId ? BUILDING_DIRECTORY[effectiveForm.locationId] ?? null : null
  const activeFloorObj = useMemo(() => {
    if (!blockDirectory?.floors?.length || !effectiveForm.floorLabel) return null
    return blockDirectory.floors.find((f) => f.code === effectiveForm.floorLabel) ?? null
  }, [blockDirectory, effectiveForm.floorLabel])

  const duplicateOpenIssues = useMemo(() => {
    if (!effectiveForm.locationId) return []
    return issues.filter(
      (item) => item.location_id === effectiveForm.locationId && item.status !== 'resolved',
    )
  }, [issues, effectiveForm.locationId])

  const filteredIssues = useMemo(() => {
    return issues.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      if (locationFilter !== 'all' && item.location_id !== locationFilter) return false
      return true
    })
  }, [issues, statusFilter, locationFilter])

  const summaryCounts = useMemo(() => {
    let open = 0
    let inProgress = 0
    let resolved = 0
    let urgent = 0
    for (const item of issues) {
      if (item.status === 'resolved') resolved += 1
      else if (item.status === 'in_progress') inProgress += 1
      else open += 1
      if (item.urgency === 'urgent' && item.status !== 'resolved') urgent += 1
    }
    return { open, inProgress, resolved, urgent }
  }, [issues])

  async function handleSubmitReport(e) {
    e.preventDefault()
    setSubmitFeedback({ type: '', text: '' })

    const title = effectiveForm.title.trim()
    const description = effectiveForm.description.trim()

    if (!isCustomPin && !selectedLocation) {
      setSubmitFeedback({ type: 'error', text: 'Select a campus location first.' })
      return
    }
    if (title.length < 3) {
      setSubmitFeedback({ type: 'error', text: 'Enter a short title (at least 3 characters).' })
      return
    }
    if (description.length < 5) {
      setSubmitFeedback({ type: 'error', text: 'Describe the issue briefly (at least 5 characters).' })
      return
    }

    setSubmitting(true)
    try {
      const created = await createIssue({
        locationId: isCustomPin ? null : selectedLocation.id,
        locationName: isCustomPin ? draftSpot.locationName : selectedLocation.name,
        floorLabel: effectiveForm.floorLabel,
        roomOrArea: effectiveForm.roomOrArea,
        mapX: isCustomPin ? draftSpot.mapX : selectedLocation.x,
        mapY: isCustomPin ? draftSpot.mapY : selectedLocation.y,
        category: effectiveForm.category,
        urgency: effectiveForm.urgency,
        title,
        description,
      })
      onIssueCreated?.(created)
      updateForm({ title: '', description: '' })
      onClearDraftSpot?.()
      setSubmitFeedback({
        type: 'success',
        text:
          backendMode === 'supabase'
            ? 'Issue submitted to the campus queue. Admins can now view and resolve it.'
            : 'Saved in local preview. Add Supabase keys in .env to sync across devices.',
      })
      setSubTabOverride('feed')
    } catch (err) {
      setSubmitFeedback({ type: 'error', text: err.message || 'Could not submit report.' })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleConfirmIssue(issueId) {
    if (confirmedSet.has(issueId)) return
    setBusyIssueId(issueId)
    try {
      const updated = await confirmIssue(issueId)
      if (updated) onIssueUpdated?.(updated)
      setConfirmedSet(getConfirmedIssueIds())
    } catch (err) {
      setAdminMsg(err.message || 'Could not confirm issue.')
    } finally {
      setBusyIssueId('')
    }
  }

  async function handleAdminSignIn(e) {
    e.preventDefault()
    setAuthError('')
    setAuthBusy(true)
    try {
      const session = await signInAdmin(adminEmail, adminPassword)
      onAdminSessionChange?.(session)
      setAdminPassword('')
    } catch (err) {
      setAuthError(err.message || 'Login failed.')
    } finally {
      setAuthBusy(false)
    }
  }

  async function handleAdminSignOut() {
    await signOutAdmin()
    onAdminSessionChange?.(null)
  }

  async function handleAdminUpdate(issue, patch) {
    setBusyIssueId(issue.id)
    setAdminMsg('')
    try {
      const updated = await updateIssueByAdmin(issue.id, patch)
      if (updated) onIssueUpdated?.(updated)
    } catch (err) {
      setAdminMsg(err.message || 'Update failed.')
    } finally {
      setBusyIssueId('')
    }
  }

  async function handleAdminDelete(issueId) {
    setBusyIssueId(issueId)
    setAdminMsg('')
    try {
      await deleteIssueByAdmin(issueId)
      onIssueDeleted?.(issueId)
      setConfirmDeleteId('')
    } catch (err) {
      setAdminMsg(err.message || 'Delete failed.')
    } finally {
      setBusyIssueId('')
    }
  }

  const canManageAsAdmin = backendMode === 'preview' || Boolean(adminSession)

  return (
    <div className="issues-panel">
      {/* Sync Mode Banner */}
      <div className={`issues-sync-bar ${backendMode === 'supabase' ? 'is-cloud' : 'is-preview'}`}>
        <div className="issues-sync-bar__left">
          {backendMode === 'supabase' ? (
            <Cloud size={14} aria-hidden="true" />
          ) : (
            <CloudOff size={14} aria-hidden="true" />
          )}
          <span>
            {backendMode === 'supabase'
              ? 'Live Cloud Sync (Supabase)'
              : 'Local Preview · Configure .env for Cloud Sync'}
          </span>
        </div>
        <div className="issues-sync-bar__actions">
          {backendMode !== 'supabase' && (
            <button
              type="button"
              className="text-link"
              onClick={() => setSetupOpen((v) => !v)}
            >
              {setupOpen ? 'Hide setup' : 'Setup'}
            </button>
          )}
          <button
            type="button"
            className="icon-chip-btn"
            onClick={onRefresh}
            aria-label="Refresh issues"
            title="Refresh issues"
          >
            <RefreshCw size={13} className={loading ? 'spin' : ''} aria-hidden="true" />
          </button>
        </div>
      </div>

      {setupOpen && backendMode !== 'supabase' && (
        <div className="info-callout issues-setup-box" role="note">
          <div>
            <strong>Enable Multi-Device Supabase Sync (Option A):</strong>
            <ol className="issues-setup-list">
              <li>Create a free project on Supabase and run <code>supabase/schema.sql</code> in SQL Editor.</li>
              <li>In Auth settings, disable public signups and add your Admin user under <strong>Users</strong>.</li>
              <li>Copy <code>.env.example</code> to <code>.env</code> with your Project URL &amp; public <code>anon</code> key, then restart Vite.</li>
            </ol>
          </div>
        </div>
      )}

      {/* Sub-navigation: Feed / Report / Admin */}
      <div className="issues-subtabs" role="tablist" aria-label="Issue center views">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'feed'}
          className={`issues-subtab ${subTab === 'feed' ? 'is-active' : ''}`}
          onClick={() => setSubTabOverride('feed')}
        >
          <span>Issues ({summaryCounts.open + summaryCounts.inProgress})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'report'}
          className={`issues-subtab ${subTab === 'report' ? 'is-active' : ''}`}
          onClick={() => setSubTabOverride('report')}
        >
          <Flag size={13} aria-hidden="true" />
          <span>Report</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'admin'}
          className={`issues-subtab ${subTab === 'admin' ? 'is-active' : ''}`}
          onClick={() => setSubTabOverride('admin')}
        >
          <ShieldCheck size={13} aria-hidden="true" />
          <span>Admin</span>
        </button>
      </div>

      {error && (
        <div className="route-alert" role="alert">
          <AlertTriangle size={15} aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      {submitFeedback.text && (
        <div
          className={submitFeedback.type === 'error' ? 'route-alert' : 'issues-success-banner'}
          role="status"
        >
          {submitFeedback.type === 'error' ? (
            <AlertTriangle size={15} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={15} aria-hidden="true" />
          )}
          <p>{submitFeedback.text}</p>
        </div>
      )}

      {/* REPORT FORM */}
      {subTab === 'report' && (
        <form className="issue-form" onSubmit={handleSubmitReport}>
          <div className="issue-field">
            <label htmlFor="issue-location" className="issue-field__label">
              Campus Location
            </label>
            {isCustomPin ? (
              <div className="issue-pin-box">
                <div>
                  <strong>{draftSpot.locationName}</strong>
                  <span>Custom spot pinned from map</span>
                </div>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    onClearDraftSpot?.()
                    updateForm({ locationId: locations[0]?.id || '' })
                  }}
                >
                  Pick place instead
                </button>
              </div>
            ) : (
              <select
                id="issue-location"
                className="route-select"
                value={effectiveForm.locationId}
                onChange={(e) =>
                  updateForm({
                    locationId: e.target.value,
                    floorLabel: '',
                    roomOrArea: '',
                  })
                }
              >
                <option value="">Select place or block…</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Floor chips from BUILDING_DIRECTORY when available */}
          {blockDirectory?.floors?.length > 0 && (
            <div className="issue-field">
              <span className="issue-field__label">Floor / Wing (optional)</span>
              <div className="preset-chips">
                {blockDirectory.floors.map((fl) => {
                  const active = effectiveForm.floorLabel === fl.code
                  return (
                    <button
                      key={fl.code}
                      type="button"
                      className={`preset-chip ${active ? 'is-selected' : ''}`}
                      onClick={() => {
                        const prevPresetNames = new Set(
                          (activeFloorObj?.items ?? []).map((it) => it.name),
                        )
                        updateForm({
                          floorLabel: active ? '' : fl.code,
                          roomOrArea: prevPresetNames.has(effectiveForm.roomOrArea)
                            ? ''
                            : effectiveForm.roomOrArea,
                        })
                      }}
                    >
                      {fl.code}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Room / Venue quick chips or free input */}
          <div className="issue-field">
            <label htmlFor="issue-room" className="issue-field__label">
              Room / Specific Spot (optional)
            </label>
            {activeFloorObj?.items?.length > 0 ? (
              <div className="preset-chips">
                {activeFloorObj.items.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    className={`preset-chip ${effectiveForm.roomOrArea === item.name ? 'is-selected' : ''}`}
                    onClick={() =>
                      updateForm({
                        floorLabel: effectiveForm.floorLabel || activeFloorObj.code,
                        roomOrArea: effectiveForm.roomOrArea === item.name ? '' : item.name,
                      })
                    }
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            ) : (
              blockDirectory?.floors?.length > 0 && (
                <p className="issue-field__hint">
                  Select a floor above for quick room/lab chips, or type any spot below.
                </p>
              )
            )}
            <input
              id="issue-room"
              type="text"
              className="meet-field__input"
              maxLength={80}
              value={effectiveForm.roomOrArea}
              onChange={(e) => updateForm({ roomOrArea: e.target.value })}
              placeholder="e.g. Room 204, West steps, Drinking water tap"
            />
          </div>

          {/* Category */}
          <div className="issue-field">
            <span className="issue-field__label">Issue Category</span>
            <div className="preset-chips">
              {ISSUE_CATEGORIES.map((cat) => {
                const selected = effectiveForm.category === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={selected}
                    className={`preset-chip ${selected ? 'is-selected' : ''}`}
                    onClick={() => updateForm({ category: cat.id })}
                  >
                    {cat.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Urgency */}
          <div className="issue-field">
            <span className="issue-field__label">Priority</span>
            <div className="preset-chips">
              {ISSUE_URGENCIES.map((u) => {
                const selected = effectiveForm.urgency === u.id
                return (
                  <button
                    key={u.id}
                    type="button"
                    aria-pressed={selected}
                    className={`preset-chip preset-chip--urgency-${u.id} ${selected ? 'is-selected' : ''}`}
                    onClick={() => updateForm({ urgency: u.id })}
                  >
                    {u.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="issue-field">
            <label htmlFor="issue-title" className="issue-field__label">
              Short Title
            </label>
            <input
              id="issue-title"
              type="text"
              required
              minLength={3}
              maxLength={100}
              className="meet-field__input"
              value={effectiveForm.title}
              onChange={(e) => updateForm({ title: e.target.value })}
              placeholder="e.g. AC not cooling / Blocked ramp / Light out"
            />
          </div>

          {/* Existing open issues duplicate-prevention box */}
          {duplicateOpenIssues.length > 0 && (
            <div className="issue-dup-box">
              <p className="issue-dup-box__title">
                Already reported at {selectedLocation?.shortLabel} — tap +1 if it&apos;s the same issue:
              </p>
              {duplicateOpenIssues.slice(0, 3).map((dup) => (
                <div key={dup.id} className="issue-dup-row">
                  <span>
                    {dup.title} ({dup.confirm_count || 1})
                  </span>
                  <button
                    type="button"
                    className="btn-inline"
                    disabled={confirmedSet.has(dup.id) || busyIssueId === dup.id}
                    onClick={() => handleConfirmIssue(dup.id)}
                  >
                    {confirmedSet.has(dup.id) ? 'Confirmed' : '+1 Same'}
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="issue-field">
            <label htmlFor="issue-desc" className="issue-field__label">
              Details
            </label>
            <textarea
              id="issue-desc"
              required
              minLength={5}
              maxLength={600}
              rows={3}
              className="issue-textarea"
              value={effectiveForm.description}
              onChange={(e) => updateForm({ description: e.target.value })}
              placeholder="Briefly describe what happened or what needs fixing..."
            />
          </div>

          <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
            <Send size={14} aria-hidden="true" />
            <span>{submitting ? 'Submitting…' : 'Submit Issue Report'}</span>
          </button>
        </form>
      )}

      {/* LIVE FEED */}
      {subTab === 'feed' && (
        <div className="issue-feed">
          <div className="issue-feed__filters">
            <div className="preset-chips">
              {[
                { id: 'all', label: `All (${issues.length})` },
                { id: 'open', label: `Open (${summaryCounts.open})` },
                { id: 'in_progress', label: `In Progress (${summaryCounts.inProgress})` },
                { id: 'resolved', label: `Resolved (${summaryCounts.resolved})` },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  className={`preset-chip ${statusFilter === st.id ? 'is-selected' : ''}`}
                  onClick={() => setStatusFilter(st.id)}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter issues by location"
              className="route-select route-select--compact"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
            >
              <option value="all">All campus places</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.shortLabel}
                </option>
              ))}
            </select>
          </div>

          {filteredIssues.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state__title">No matching reports</p>
              <p className="empty-state__desc">
                Tap <strong>Report</strong> above to flag a maintenance issue, hazard, or map correction.
              </p>
            </div>
          ) : (
            <ul className="issue-list">
              {filteredIssues.map((item) => {
                const isConfirmed = confirmedSet.has(item.id)
                return (
                  <li key={item.id} className={`issue-card issue-card--${item.status}`}>
                    <div className="issue-card__top">
                      <span className={`issue-status-pill issue-status-pill--${item.status}`}>
                        {item.status === 'resolved' ? (
                          <CheckCircle2 size={12} aria-hidden="true" />
                        ) : item.status === 'in_progress' ? (
                          <Clock size={12} aria-hidden="true" />
                        ) : (
                          <AlertTriangle size={12} aria-hidden="true" />
                        )}
                        <span>{issueStatusLabel(item.status)}</span>
                      </span>
                      <div className="issue-card__meta-right">
                        <span
                          className={`issue-urgency-pill issue-urgency-pill--${item.urgency || 'normal'}`}
                        >
                          {issueUrgencyLabel(item.urgency)}
                        </span>
                        <span className="issue-time">{formatRelativeTime(item.created_at)}</span>
                      </div>
                    </div>

                    <h3 className="issue-card__title">{item.title}</h3>
                    <p className="issue-card__place">
                      <strong>{item.location_name}</strong>
                      {item.floor_label ? ` · ${item.floor_label}` : ''}
                      {item.room_or_area ? ` · ${item.room_or_area}` : ''}
                      {' · '}
                      <span>{issueCategoryLabel(item.category)}</span>
                    </p>
                    <p className="issue-card__desc">{item.description}</p>

                    {item.admin_note && (
                      <div className="issue-admin-note">
                        <strong>Admin Update:</strong> {item.admin_note}
                      </div>
                    )}

                    <div className="issue-card__footer">
                      <button
                        type="button"
                        className="btn-inline"
                        onClick={() => onFocusMapSpot?.(item.map_x, item.map_y, item.location_id)}
                      >
                        <MapPin size={12} aria-hidden="true" />
                        <span>Show on map</span>
                      </button>

                      {item.status !== 'resolved' && (
                        <button
                          type="button"
                          className={`btn-inline ${isConfirmed ? 'is-confirmed' : ''}`}
                          disabled={isConfirmed || busyIssueId === item.id}
                          onClick={() => handleConfirmIssue(item.id)}
                        >
                          <ThumbsUp size={12} aria-hidden="true" />
                          <span>
                            {isConfirmed ? 'Confirmed' : '+1 Same'} ({item.confirm_count || 1})
                          </span>
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}

      {/* ADMIN VIEW */}
      {subTab === 'admin' && (
        <div className="issue-admin">
          {!canManageAsAdmin ? (
            <form className="admin-login-card" onSubmit={handleAdminSignIn}>
              <div className="admin-login-card__head">
                <Lock size={16} aria-hidden="true" />
                <div>
                  <strong>Admin Sign In</strong>
                  <p>Sign in with your Supabase Admin account to update or resolve issues.</p>
                </div>
              </div>

              {authError && (
                <div className="route-alert" role="alert">
                  <AlertTriangle size={14} aria-hidden="true" />
                  <p>{authError}</p>
                </div>
              )}

              <div className="issue-field">
                <label htmlFor="admin-email" className="issue-field__label">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  className="meet-field__input"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@cmrit.ac.in"
                />
              </div>

              <div className="issue-field">
                <label htmlFor="admin-pass" className="issue-field__label">
                  Password
                </label>
                <input
                  id="admin-pass"
                  type="password"
                  required
                  className="meet-field__input"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn--primary btn--full" disabled={authBusy}>
                <ShieldCheck size={14} aria-hidden="true" />
                <span>{authBusy ? 'Signing in…' : 'Sign In as Admin'}</span>
              </button>
            </form>
          ) : (
            <>
              <div className="admin-session-bar">
                <div>
                  <strong>
                    {backendMode === 'supabase'
                      ? `Signed in: ${adminSession?.user?.email || 'Admin'}`
                      : 'Local Admin Preview'}
                  </strong>
                  <span>
                    {summaryCounts.urgent > 0 ? `${summaryCounts.urgent} urgent · ` : ''}
                    {summaryCounts.open} open · {summaryCounts.inProgress} in progress ·{' '}
                    {summaryCounts.resolved} resolved
                  </span>
                </div>
                {backendMode === 'supabase' && (
                  <button type="button" className="btn-inline" onClick={handleAdminSignOut}>
                    <LogOut size={12} aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                )}
              </div>

              {adminMsg && (
                <div className="route-alert" role="alert">
                  <AlertTriangle size={14} aria-hidden="true" />
                  <p>{adminMsg}</p>
                </div>
              )}

              <ul className="issue-list">
                {issues.map((item) => {
                  const noteVal =
                    adminDraftNotes[item.id] !== undefined
                      ? adminDraftNotes[item.id]
                      : item.admin_note || ''
                  const isBusy = busyIssueId === item.id

                  return (
                    <li key={item.id} className={`issue-card issue-card--${item.status}`}>
                      <div className="issue-card__top">
                        <div className="issue-card__meta-left">
                          <span className={`issue-status-pill issue-status-pill--${item.status}`}>
                            <span>{issueStatusLabel(item.status)}</span>
                          </span>
                          <span
                            className={`issue-urgency-pill issue-urgency-pill--${item.urgency || 'normal'}`}
                          >
                            {issueUrgencyLabel(item.urgency)}
                          </span>
                        </div>
                        <span className="issue-time">
                          {item.confirm_count || 1} report{(item.confirm_count || 1) > 1 ? 's' : ''} ·{' '}
                          {formatRelativeTime(item.created_at)}
                        </span>
                      </div>

                      <h3 className="issue-card__title">{item.title}</h3>
                      <p className="issue-card__place">
                        <strong>{item.location_name}</strong>
                        {item.floor_label ? ` · ${item.floor_label}` : ''}
                        {item.room_or_area ? ` · ${item.room_or_area}` : ''}
                        {' · '}
                        <span>{issueCategoryLabel(item.category)}</span>
                      </p>
                      <p className="issue-card__desc">{item.description}</p>

                      {/* Status transition buttons */}
                      <div className="admin-status-row" role="group" aria-label="Change status">
                        {ISSUE_STATUSES.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            disabled={isBusy}
                            className={`admin-status-btn ${item.status === st.id ? 'is-active' : ''}`}
                            onClick={() =>
                              handleAdminUpdate(item, {
                                status: st.id,
                                adminNote: noteVal,
                              })
                            }
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>

                      {/* Resolution / update note */}
                      <div className="admin-note-row">
                        <input
                          type="text"
                          className="meet-field__input"
                          maxLength={400}
                          placeholder="Resolution / progress note visible to users..."
                          value={noteVal}
                          onChange={(e) =>
                            setAdminDraftNotes((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="btn-inline"
                          disabled={isBusy}
                          onClick={() => handleAdminUpdate(item, { adminNote: noteVal })}
                        >
                          <Check size={12} aria-hidden="true" />
                          <span>Save</span>
                        </button>
                      </div>

                      <div className="admin-tools-row">
                        {item.status !== 'resolved' && (
                          <button
                            type="button"
                            className={`btn-inline ${item.public_alert ? 'is-alert-on' : ''}`}
                            disabled={isBusy}
                            onClick={() =>
                              handleAdminUpdate(item, {
                                publicAlert: !item.public_alert,
                              })
                            }
                          >
                            <BellRing size={12} aria-hidden="true" />
                            <span>{item.public_alert ? 'Map Alert ON' : 'Show Map Alert'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          className="btn-inline"
                          onClick={() => onFocusMapSpot?.(item.map_x, item.map_y, item.location_id)}
                        >
                          <MapPin size={12} aria-hidden="true" />
                          <span>Locate</span>
                        </button>

                        {confirmDeleteId === item.id ? (
                          <button
                            type="button"
                            className="btn-inline btn-inline--danger"
                            disabled={isBusy}
                            onClick={() => handleAdminDelete(item.id)}
                          >
                            Confirm Delete
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn-inline btn-inline--danger"
                            onClick={() => setConfirmDeleteId(item.id)}
                          >
                            <Trash2 size={12} aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}
