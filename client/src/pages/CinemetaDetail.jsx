import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { fetchAddonStreams } from '../lib/addons.js'
import '../styles/moviedetail.css'

const CINEMETA_BASE = 'https://v3-cinemeta.strem.io'

function getPlaybackError(video) {
  const code = video?.error?.code
  const messages = {
    1: 'Playback was aborted before the stream could start.',
    2: 'A network error interrupted the stream. The host may be unreachable or blocking this request.',
    3: 'The browser received media data but could not decode it.',
    4: 'This stream format or URL is not supported by the current player.',
  }
  return messages[code] || 'The stream failed to start. Check the stream URL, format, and provider requirements.'
}

function getStreamDiagnostics(stream) {
  let host = 'Unknown'
  let extension = 'Not identifiable'
  try {
    const url = new URL(stream.url)
    host = url.hostname
    const match = url.pathname.match(/\.([a-z0-9]{2,5})$/i)
    if (match) extension = match[1].toLowerCase()
  } catch {
    // Keep safe fallback values for non-standard stream URLs.
  }
  const headers = stream.behaviorHints?.proxyHeaders?.request || {}
  return {
    host,
    extension,
    mimeType: stream.mimeType || 'Not declared',
    proxyHeaderNames: Object.keys(headers),
    hasProxyHeaders: Object.keys(headers).length > 0,
    hasBehaviorHints: Boolean(stream.behaviorHints),
    behaviorHintKeys: Object.keys(stream.behaviorHints || {}),
    filename: stream.behaviorHints?.filename || stream.filename || 'Not declared',
    notWebReady: Boolean(stream.behaviorHints?.notWebReady),
    streamType: stream.type || 'Not declared',
  }
}

function CinemetaDetail() {
  const { type, id } = useParams()
  const [meta, setMeta] = useState(null)
  const [sources, setSources] = useState([])
  const [loading, setLoading] = useState(true)
  const [sourcesLoading, setSourcesLoading] = useState(true)
  const [error, setError] = useState('')
  const [nowPlaying, setNowPlaying] = useState(null)
  const [playbackStatus, setPlaybackStatus] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        setLoading(true)
        setSourcesLoading(true)
        setError('')
        const response = await fetch(
          `${CINEMETA_BASE}/meta/${encodeURIComponent(type)}/${encodeURIComponent(id)}.json`,
          { signal: controller.signal, headers: { Accept: 'application/json' } }
        )
        if (!response.ok) throw new Error(`Cinemeta metadata request failed (${response.status})`)
        const data = await response.json()
        if (controller.signal.aborted) return
        setMeta(data.meta || null)
        const streamResults = await fetchAddonStreams(type, id)
        if (!controller.signal.aborted) setSources(streamResults)
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message || 'Could not load title.')
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
          setSourcesLoading(false)
        }
      }
    }
    load()
    return () => controller.abort()
  }, [type, id])

  if (loading) return <div className="loading-screen">Loading title…</div>
  if (error) return <div className="loading-screen">Error: {error}</div>
  if (!meta) return <div className="loading-screen">Title not found.</div>

  const title = meta.name || 'Untitled'
  const backdrop = meta.background || meta.poster
  return (
    <div className="movie-detail-page">
      <div className="movie-detail-hero">
        {backdrop && <img src={backdrop} alt="" className="movie-detail-backdrop" />}
        <div className="movie-detail-info">
          {meta.poster && <img src={meta.poster} alt={title} className="movie-detail-poster" />}
          <div className="movie-detail-text">
            <h1 className="movie-detail-title">{title}</h1>
            <p className="movie-detail-overview">{meta.description || ''}</p>
            <p className="movie-detail-meta">
              {meta.releaseInfo || ''}{meta.runtime ? ` · ${meta.runtime}` : ''}{' · '}
              {Array.isArray(meta.genres) ? meta.genres.join(', ') : ''}
            </p>
          </div>
        </div>
      </div>

      {nowPlaying && (
        <div className="movie-player-block">
          <h2 className="movie-player-title">Now Playing: {nowPlaying.label}</h2>
          <video
            key={nowPlaying.url}
            className="movie-player-video"
            src={nowPlaying.url}
            controls
            autoPlay
            playsInline
            preload="auto"
            onLoadStart={() => setPlaybackStatus('Connecting to stream…')}
            onWaiting={() => setPlaybackStatus('Waiting for media data…')}
            onStalled={() => setPlaybackStatus('The stream host has stalled or stopped sending data.')}
            onCanPlay={() => setPlaybackStatus('Stream is ready.')}
            onPlaying={() => setPlaybackStatus('Playback started.')}
            onError={(event) => setPlaybackStatus(getPlaybackError(event.currentTarget))}
          />
          {playbackStatus && (
            <p className="source-error" role="status" aria-live="polite">{playbackStatus}</p>
          )}
          <div className="source-empty" aria-label="Stream diagnostics">
            <strong>Stream diagnostics</strong>
            <p>Host: {nowPlaying.diagnostics.host}</p>
            <p>URL extension: {nowPlaying.diagnostics.extension}</p>
            <p>Declared MIME type: {nowPlaying.diagnostics.mimeType}</p>
            <p>Provider request headers: {nowPlaying.diagnostics.hasProxyHeaders ? nowPlaying.diagnostics.proxyHeaderNames.join(', ') : 'None'}</p>
            <p>Behavior hints: {nowPlaying.diagnostics.hasBehaviorHints ? 'Present' : 'None'}</p>
            <p>Behavior hint fields: {nowPlaying.diagnostics.behaviorHintKeys.length ? nowPlaying.diagnostics.behaviorHintKeys.join(', ') : 'None'}</p>
            <p>Provider filename: {nowPlaying.diagnostics.filename}</p>
            <p>Not web-ready: {nowPlaying.diagnostics.notWebReady ? 'Yes' : 'No'}</p>
            <p>Stream type: {nowPlaying.diagnostics.streamType}</p>
          </div>
        </div>
      )}

      <div className="movie-detail-sources">
        <h2 className="movie-detail-sources-title">Sources</h2>
        {sourcesLoading ? (
          <p>Finding streams from installed addons…</p>
        ) : sources.length === 0 ? (
          <p>No compatible streams found. Add a stream provider or try again later.</p>
        ) : sources.map((source) => (
          <div key={source.addon_id} className="source-block">
            <h3 className="source-addon-name">{source.addon_name}</h3>
            {source.error ? <p className="source-error">{source.error}</p>
              : source.info ? <p className="source-empty">{source.info}</p>
              : source.streams.length === 0 ? <p className="source-empty">No streams found.</p>
              : <ul className="source-stream-list">
                {source.streams.map((stream, index) => {
                  const label = stream.title || stream.name || 'Unnamed stream'
                  const link = stream.url || stream.externalUrl
                  return <li key={`${source.addon_id}-${index}`} className="source-stream-item">
                    {stream.url && stream.behaviorHints?.notWebReady === true ? (
                      <span className="source-stream-unlinked">{label} · Not playable in browser</span>
                    ) : stream.url ? (
                      <button
                        className="source-stream-play"
                        onClick={() => {
                          setPlaybackStatus('Preparing stream…')
                          setNowPlaying({
                            url: stream.url,
                            label,
                            diagnostics: getStreamDiagnostics(stream),
                          })
                        }}
                      >▶ {label}</button>
                    ) : link ? (
                      <a href={link} className="source-stream-link" target="_blank" rel="noopener noreferrer">{label}</a>
                    ) : <span className="source-stream-unlinked">{label}</span>}
                  </li>
                })}
              </ul>}
          </div>
        ))}
      </div>
    </div>
  )
}

export default CinemetaDetail
