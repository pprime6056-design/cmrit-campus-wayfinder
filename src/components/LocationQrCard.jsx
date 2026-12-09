import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { AlertTriangle, Check, Copy, Download, Printer } from 'lucide-react'
import { categoryLabel } from '../data/categories'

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

function buildLocationUrl(locationId, baseOrigin) {
  const params = `to=${encodeURIComponent(locationId)}&location=${encodeURIComponent(locationId)}`
  if (!baseOrigin) return `?${params}`
  try {
    const clean = baseOrigin.trim().replace(/\/+$/, '')
    const url = new URL(clean)
    url.search = `?${params}`
    url.hash = ''
    return url.toString()
  } catch {
    return `?${params}`
  }
}

export default function LocationQrCard({ location }) {
  const [baseOrigin, setBaseOrigin] = useState(getDefaultOrigin)
  const [qrState, setQrState] = useState({ url: '', dataUrl: '', error: '' })
  const [copiedUrl, setCopiedUrl] = useState('')

  const locationUrl = useMemo(
    () => buildLocationUrl(location.id, baseOrigin),
    [location.id, baseOrigin],
  )
  const isLocalhost = isLoopbackHost(baseOrigin)

  useEffect(() => {
    let active = true

    QRCode.toDataURL(locationUrl, {
      width: 512,
      margin: 2,
      color: {
        dark: '#0c2340',
        light: '#ffffff',
      },
    })
      .then((dataUrl) => {
        if (active) {
          setQrState({ url: locationUrl, dataUrl, error: '' })
        }
      })
      .catch(() => {
        if (active) {
          setQrState({ url: locationUrl, dataUrl: '', error: 'Unable to generate QR code.' })
        }
      })

    return () => {
      active = false
    }
  }, [locationUrl])

  const isReady = qrState.url === locationUrl && Boolean(qrState.dataUrl)
  const hasError = qrState.url === locationUrl && Boolean(qrState.error)
  const isCopied = copiedUrl === locationUrl

  async function handleCopyLink() {
    if (!navigator.clipboard?.writeText) return
    try {
      await navigator.clipboard.writeText(locationUrl)
      setCopiedUrl(locationUrl)
      window.setTimeout(() => {
        setCopiedUrl((current) => (current === locationUrl ? '' : current))
      }, 2000)
    } catch {
      // Clipboard access may be blocked in non-HTTPS contexts
    }
  }

  function handlePrint() {
    window.print()
  }

  return (
    <div id="location-qr-card" className="qr-card" role="region" aria-label={`QR code for ${location.name}`}>
      <div className="qr-card__print-header">
        <p className="qr-card__college">CMR Institute of Technology · Campus Wayfinder</p>
        <h3 className="qr-card__print-title">{location.name}</h3>
        <p className="qr-card__print-meta">{categoryLabel(location.category)}</p>
      </div>

      {isLocalhost && (
        <div className="qr-card__warn" role="note">
          <AlertTriangle size={15} aria-hidden="true" />
          <p>
            You are viewing on <code>localhost</code>/<code>127.0.0.1</code> — a phone cannot reach a localhost QR code. Open the site via your HTTPS tunnel or enter your public/LAN URL below before scanning.
          </p>
        </div>
      )}

      <div className="qr-card__origin-field">
        <label htmlFor="qr-base-origin" className="qr-card__origin-label">
          Site URL for QR code
        </label>
        <input
          id="qr-base-origin"
          type="url"
          className="qr-card__origin-input"
          value={baseOrigin}
          onChange={(e) => setBaseOrigin(e.target.value)}
          placeholder="https://your-campus-site.example"
        />
      </div>

      <div className="qr-card__preview">
        {isReady ? (
          <img
            src={qrState.dataUrl}
            alt={`QR code that opens Directions to ${location.name}`}
            className="qr-card__img"
            width={180}
            height={180}
          />
        ) : hasError ? (
          <p className="qr-card__status" role="alert">
            {qrState.error}
          </p>
        ) : (
          <p className="qr-card__status">Generating QR code...</p>
        )}
      </div>

      <p className="qr-card__caption">
        Scanning opens <strong>Directions</strong> with <strong>{location.name}</strong> set as Destination.
      </p>

      <div className="qr-card__url-row">
        <code className="qr-card__url">{locationUrl}</code>
        {typeof navigator !== 'undefined' && navigator.clipboard ? (
          <button
            type="button"
            className="qr-card__copy-btn"
            onClick={handleCopyLink}
            aria-label={isCopied ? 'Link copied' : 'Copy location link'}
            title={isCopied ? 'Copied' : 'Copy link'}
          >
            {isCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          </button>
        ) : null}
      </div>

      <div className="qr-card__actions">
        {isReady ? (
          <a
            href={qrState.dataUrl}
            download={`${location.id}-qr.png`}
            className="qr-card__btn qr-card__btn--primary"
          >
            <Download size={15} aria-hidden="true" />
            <span>Download PNG</span>
          </a>
        ) : (
          <button type="button" className="qr-card__btn qr-card__btn--primary" disabled>
            <Download size={15} aria-hidden="true" />
            <span>Download PNG</span>
          </button>
        )}

        <button
          type="button"
          className="qr-card__btn qr-card__btn--secondary"
          onClick={handlePrint}
          disabled={!isReady}
        >
          <Printer size={15} aria-hidden="true" />
          <span>Print</span>
        </button>
      </div>

      <p className="qr-card__print-note">
        CMRIT Campus Wayfinder · Scan for walking directions to {location.name}.
      </p>
    </div>
  )
}
