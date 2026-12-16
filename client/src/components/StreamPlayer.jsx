import { useEffect, useRef, useState } from 'react'
import { getPlaybackError } from '../lib/playback.js'

export default function StreamPlayer({ url, label, onClose }) {
  const sectionRef = useRef(null)
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState('Connecting to video…')
  const [failed, setFailed] = useState(false)
  const source = new URL(url)
  const formatHint = source.pathname.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase()

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    sectionRef.current?.focus({ preventScroll: true })
    sectionRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' })
  }, [])

  function retry() {
    setFailed(false)
    setStatus('Connecting to video…')
    setAttempt((previous) => previous + 1)
  }

  return (
    <section ref={sectionRef} className="movie-player-block" aria-label="Video player" tabIndex={-1}>
      <div className="movie-player-toolbar">
        <h2 className="movie-player-title">Now Playing: {label}</h2>
        <button type="button" className="movie-player-action" onClick={onClose}>Close video</button>
      </div>
      {!failed && <video
        key={attempt}
        className="movie-player-video"
        src={url}
        controls
        autoPlay
        playsInline
        preload="metadata"
        onWaiting={() => setStatus('Buffering…')}
        onStalled={() => setStatus('The video host is taking longer to respond.')}
        onCanPlay={() => setStatus('Ready. Use the play button if playback hasn’t started.')}
        onPlaying={() => setStatus('')}
        onError={(event) => {
          setStatus(getPlaybackError(event.currentTarget.error?.code))
          setFailed(true)
        }}
      />}
      <p className="movie-player-status" role="status">{status}</p>
      {failed && (
        <>
          <button type="button" className="movie-player-action" onClick={retry}>Retry video</button>
          <details className="movie-player-status">
            <summary>Stream diagnostics</summary>
            <p>Host: {source.hostname}</p>
            <p>File extension: {formatHint || 'Not identifiable'}</p>
          </details>
        </>
      )}
    </section>
  )
}
