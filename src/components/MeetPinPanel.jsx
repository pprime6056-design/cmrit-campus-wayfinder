import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Flag,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  QrCode,
  Send,
  Share2,
  Trash2,
  Users,
} from 'lucide-react'
import { buildMeetPinUrl, findNearestWalkwayJunction } from '../utils/meetPin'

function getDefaultOrigin() {
  if (typeof window === 'undefined') return ''
  return window.location.origin
}

function isLoopbackHost(origin) {
  try {
    const u = new URL(origin)
    return u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '[::1]'
  } catch {
    return false
  }
}

export default function MeetPinPanel({
  meetPin,
  onLabelChange,
  onSetAsDestination,
  onSetAsStart,
  onReportIssueHere,
  onRemove,
  onBack,
}) {
  const [baseOrigin, setBaseOrigin] = useState(getDefaultOrigin)
  const [qrOpen, setQrOpen] = useState(false)
  const [qrState, setQrState] = useState({ url: '', dataUrl: '', error: '' })
  const [copied, setCopied] = useState(false)
  const [sharePickerOpen, setSharePickerOpen] = useState(false)
  const [sharedFeedback, setSharedFeedback] = useState(false)

  const nearest = useMemo(
    () => (meetPin ? findNearestWalkwayJunction(meetPin.x, meetPin.y) : null),
    [meetPin],
  )

  const shareUrl = useMemo(
    () => (meetPin ? buildMeetPinUrl(meetPin, baseOrigin) : ''),
    [meetPin, baseOrigin],
  )
  const isLocalhost = isLoopbackHost(baseOrigin)

  useEffect(() => {
    if (!qrOpen || !shareUrl) return undefined
    let active = true
    QRCode.toDataURL(shareUrl, {
      width: 480,
      margin: 2,
      color: { dark: '#0c2340', light: '#ffffff' },
    })
      .then((dataUrl) => {
        if (active) setQrState({ url: shareUrl, dataUrl, error: '' })
      })
      .catch(() => {
        if (active) setQrState({ url: shareUrl, dataUrl: '', error: 'Unable to generate QR code.' })
      })
    return () => {
      active = false
    }
  }, [qrOpen, shareUrl])

  if (!meetPin) return null

  async function handleCopy() {
    if (!navigator.clipboard?.writeText) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard unavailable
    }
  }

  const spotTitle = meetPin.label?.trim() || 'Campus Meet-Up Spot'
  const shareTitle = `Meet me at CMRIT · ${spotTitle}`
  const shareText = `Meet me at "${spotTitle}" on CMRIT campus — open for walking directions:`

  async function handleShareLocation() {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        })
        setSharedFeedback(true)
        window.setTimeout(() => setSharedFeedback(false), 2000)
        return
      } catch (err) {
        if (err?.name === 'AbortError') return
        // Fall through to in-app app shortcuts if native Web Share fails
      }
    }
    setSharePickerOpen((v) => !v)
  }

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`
  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(shareTitle)}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`
  const mailtoUrl = `mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`

  return (
    <section className="place-details" aria-live="polite" aria-label="Meet-Up Pin details">
      <div className="place-details__nav">
        <button type="button" className="back-btn" onClick={onBack}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>All places</span>
        </button>

        <div className="place-details__tools">
          <button
            type="button"
            className="icon-chip-btn"
            onClick={handleCopy}
            aria-label={copied ? 'Share link copied' : 'Copy Meet-Up link'}
            title="Copy Meet-Up link"
          >
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className={`icon-chip-btn ${qrOpen ? 'is-active' : ''}`}
            onClick={() => setQrOpen((v) => !v)}
            aria-expanded={qrOpen}
            aria-label={qrOpen ? 'Hide Meet-Up QR code' : 'Show Meet-Up QR code'}
            title="Show Meet-Up QR code"
          >
            <QrCode size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-chip-btn icon-chip-btn--danger"
            onClick={onRemove}
            aria-label="Remove Meet-Up pin"
            title="Remove pin"
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="place-details__header">
        <span className="place-details__badge place-details__badge--meet">
          <Users size={14} aria-hidden="true" />
          <span>Meet Me Here Pin</span>
        </span>
        <h2 className="place-details__title">{meetPin.label || 'Campus Meet-Up Spot'}</h2>
      </div>

      <div className="meet-field">
        <label htmlFor="meet-pin-label" className="meet-field__label">
          Spot description (shown to friends)
        </label>
        <input
          id="meet-pin-label"
          type="text"
          className="meet-field__input"
          value={meetPin.label}
          maxLength={80}
          onChange={(e) => onLabelChange(e.target.value)}
          placeholder="e.g. North side of Football Ground"
        />
      </div>

      {nearest && (
        <p className="place-details__summary">
          Nearest walkable path: <strong>{nearest.node.label}</strong> (~{nearest.distanceMeters} m). Friends route along the blue paths to this edge.
        </p>
      )}

      <div className="place-details__actions">
        <button type="button" className="btn btn--primary" onClick={onSetAsDestination}>
          <Navigation size={15} aria-hidden="true" />
          <span>Directions</span>
        </button>
        <button type="button" className="btn btn--secondary" onClick={onSetAsStart}>
          <MapPin size={15} aria-hidden="true" />
          <span>Set as start</span>
        </button>
      </div>

      <div className="meet-share-box">
        <button type="button" className="btn btn--primary btn--full" onClick={handleShareLocation}>
          {sharedFeedback ? <Check size={15} aria-hidden="true" /> : <Share2 size={15} aria-hidden="true" />}
          <span>{sharedFeedback ? 'Location shared!' : 'Share location'}</span>
        </button>

        {sharePickerOpen && (
          <div className="share-app-sheet" role="region" aria-label="Share Meet-Up spot via app">
            <p className="share-app-sheet__title">Choose an app to share with:</p>
            <div className="share-app-grid">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="share-app-chip share-app-chip--wa"
              >
                <MessageCircle size={14} aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
              <a
                href={gmailUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="share-app-chip share-app-chip--gmail"
              >
                <Mail size={14} aria-hidden="true" />
                <span>Gmail</span>
              </a>
              <a href={mailtoUrl} className="share-app-chip">
                <Mail size={14} aria-hidden="true" />
                <span>Mail App</span>
              </a>
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="share-app-chip share-app-chip--tg"
              >
                <Send size={14} aria-hidden="true" />
                <span>Telegram</span>
              </a>
            </div>
            <button type="button" className="btn btn--secondary btn--full" onClick={handleCopy}>
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copied ? 'Link copied!' : 'Copy link instead'}</span>
            </button>
          </div>
        )}

        <button
          type="button"
          className="btn btn--secondary btn--full"
          onClick={() => onReportIssueHere?.(meetPin)}
        >
          <Flag size={15} aria-hidden="true" />
          <span>Report issue at this spot</span>
        </button>
      </div>

      {qrOpen && (
        <div className="qr-card" role="region" aria-label="Meet-Up Pin QR code">
          {isLocalhost && (
            <div className="qr-card__warn" role="note">
              <AlertTriangle size={15} aria-hidden="true" />
              <p>
                You are on <code>localhost</code> — open your HTTPS tunnel URL or enter it below so a friend&apos;s phone can scan this QR code.
              </p>
            </div>
          )}

          <div className="qr-card__origin-field">
            <label htmlFor="meet-qr-origin" className="qr-card__origin-label">
              Site URL for QR code
            </label>
            <input
              id="meet-qr-origin"
              type="url"
              className="qr-card__origin-input"
              value={baseOrigin}
              onChange={(e) => setBaseOrigin(e.target.value)}
            />
          </div>

          <div className="qr-card__preview">
            {qrState.url === shareUrl && qrState.dataUrl ? (
              <img
                src={qrState.dataUrl}
                alt={`QR code for meeting spot: ${meetPin.label}`}
                className="qr-card__img"
                width={170}
                height={170}
              />
            ) : (
              <p className="qr-card__status">{qrState.error || 'Generating QR code...'}</p>
            )}
          </div>

          <p className="qr-card__caption">
            Friends scan to open <strong>Directions</strong> straight to <strong>{meetPin.label}</strong>.
          </p>
        </div>
      )}
    </section>
  )
}
