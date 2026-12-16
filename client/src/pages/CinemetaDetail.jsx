import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { fetchAddonStreams } from '../lib/addons.js'
import { getSeriesEpisodes } from '../lib/episodes.js'
import StreamOption from '../components/StreamOption.jsx'
import StreamPlayer from '../components/StreamPlayer.jsx'
import '../styles/moviedetail.css'

const CINEMETA_BASE = 'https://v3-cinemeta.strem.io'

function TitleSources({ type, videoId }) {
  const [sources, setSources] = useState([])
  const [sourcesLoading, setSourcesLoading] = useState(true)
  const [nowPlaying, setNowPlaying] = useState(null)
  useEffect(() => {
    let active = true
    async function load() {
      const results = await fetchAddonStreams(type, videoId)
      if (active) {
        setSources(results)
        setSourcesLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [type, videoId])
  return (
    <>
      {nowPlaying && <StreamPlayer key={nowPlaying.revision} {...nowPlaying} onClose={() => setNowPlaying(null)} />}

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
                {source.streams.map((stream, index) => (
                  <li key={`${source.addon_id}-${index}`} className="source-stream-item">
                    <StreamOption stream={stream} onPlay={(url, label) => setNowPlaying((previous) => ({
                      url, label, revision: (previous?.revision ?? 0) + 1,
                    }))} />
                  </li>
                ))}
              </ul>}
          </div>
        ))}
      </div>
    </>
  )
}

function CinemetaTitle({ type, id }) {
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedVideo, setSelectedVideo] = useState('')
  const episodes = type === 'series' ? getSeriesEpisodes(meta?.videos) : []
  const selectedEpisode = episodes.find((episode) => episode.id === selectedVideo)
  const videoId = type === 'series' ? selectedEpisode?.id : id

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(
          `${CINEMETA_BASE}/meta/${encodeURIComponent(type)}/${encodeURIComponent(id)}.json`,
          { signal: controller.signal, headers: { Accept: 'application/json' } }
        )
        if (!response.ok) throw new Error(`Cinemeta metadata request failed (${response.status})`)
        const data = await response.json()
        if (!controller.signal.aborted) setMeta(data.meta || null)
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message || 'Could not load title.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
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

      {type === 'series' && (
        <section aria-label="Episodes" className="movie-detail-sources">
          {episodes.length ? (
            <>
              <label className="movie-episode-label" htmlFor="watch-episode">Choose an episode</label>
              <select id="watch-episode" className="movie-episode-select" value={selectedVideo} onChange={(event) => setSelectedVideo(event.target.value)}>
                <option value="">Select an episode to see sources</option>
                {episodes.map((episode) => <option key={episode.id} value={episode.id}>{episode.label}</option>)}
              </select>
            </>
          ) : <p>No episodes are available from the catalogue.</p>}
        </section>
      )}
      {videoId && <TitleSources key={videoId} type={type} videoId={videoId} />}
    </div>
  )
}

export default function CinemetaDetail() {
  const { type, id } = useParams()
  return <CinemetaTitle key={`${type}:${id}`} type={type} id={id} />
}
