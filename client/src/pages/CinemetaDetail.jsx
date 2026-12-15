import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { fetchAddonStreams } from '../lib/addons.js'
import '../styles/moviedetail.css'

const CINEMETA_BASE = 'https://v3-cinemeta.strem.io'

function CinemetaDetail() {
  const { type, id } = useParams()
  const [meta, setMeta] = useState(null)
  const [sources, setSources] = useState([])
  const [loading, setLoading] = useState(true)
  const [sourcesLoading, setSourcesLoading] = useState(true)
  const [error, setError] = useState('')
  const [nowPlaying, setNowPlaying] = useState(null)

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
          <video className="movie-player-video" src={nowPlaying.url} controls autoPlay />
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
                    {stream.url ? (
                      <button className="source-stream-play" onClick={() => setNowPlaying({ url: stream.url, label })}>▶ {label}</button>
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
