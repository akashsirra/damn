import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { fetchMovieStreams } from '../lib/addons.js'
import '../styles/moviedetail.css'

const API_URL = import.meta.env.VITE_API_URL || 'https://damn-server.onrender.com'
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500'

function getStreamLink(stream) {
  if (stream.url) return stream.url
  if (stream.externalUrl) return stream.externalUrl
  if (stream.infoHash) {
    const dn = encodeURIComponent(stream.title || stream.name || 'stream')
    return `magnet:?xt=urn:btih:${stream.infoHash}&dn=${dn}`
  }
  return null
}

function isPlayableUrl(stream) {
  return Boolean(stream.url)
}

function MovieDetailSkeleton() {
  return (
    <div className="movie-detail-page">
      <div className="movie-detail-hero">
        <div className="skeleton movie-detail-skeleton-backdrop" />
        <div className="movie-detail-info">
          <div className="skeleton movie-detail-skeleton-poster" />
          <div className="movie-detail-text">
            <div className="skeleton movie-detail-skeleton-title" />
            <div className="skeleton movie-detail-skeleton-line" />
            <div className="skeleton movie-detail-skeleton-line" />
            <div className="skeleton movie-detail-skeleton-line-short" />
          </div>
        </div>
      </div>
    </div>
  )
}

function MovieDetail() {
  const { id } = useParams()
  const [movie, setMovie] = useState(null)
  const [sources, setSources] = useState([])
  const [loading, setLoading] = useState(true)
  const [sourcesLoading, setSourcesLoading] = useState(true)
  const [nowPlaying, setNowPlaying] = useState(null)
  const [error, setError] = useState(null)
  const playerRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()

    async function fetchMovie() {
      try {
        setLoading(true)
        setSourcesLoading(true)
        setError(null)
        setMovie(null)
        setSources([])

        const res = await fetch(`${API_URL}/api/tmdb/movie/${id}`, { signal: controller.signal })
        if (!res.ok) throw new Error('Failed to fetch movie details')
        const data = await res.json()
        if (controller.signal.aborted) return
        setMovie(data)

        if (data.imdb_id) {
          const streamResults = await fetchMovieStreams(data.imdb_id)
          if (!controller.signal.aborted) setSources(streamResults)
        } else {
          setSources([])
        }
      } catch (err) {
        if (err.name !== 'AbortError' && !controller.signal.aborted) {
          console.error('Failed to fetch movie:', err)
          setError(err.message || 'Something went wrong')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
          setSourcesLoading(false)
        }
      }
    }

    fetchMovie()
    return () => controller.abort()
  }, [id])

  function handlePlay(stream, label) {
    if (!stream?.url) return
    setNowPlaying({ url: stream.url, label })
    setTimeout(() => playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  if (loading) return <MovieDetailSkeleton />
  if (error) return <div className="loading-screen">Error: {error}</div>
  if (!movie) return <div className="loading-screen">Movie not found.</div>

  return (
    <div className="movie-detail-page">
      <div className="movie-detail-hero">
        {movie.backdrop_path && (
          <img src={`${TMDB_IMAGE_BASE}${movie.backdrop_path}`} alt={movie.title} className="movie-detail-backdrop" />
        )}
        <div className="movie-detail-info">
          {movie.poster_path && (
            <img src={`${TMDB_IMAGE_BASE}${movie.poster_path}`} alt={movie.title} className="movie-detail-poster" />
          )}
          <div className="movie-detail-text">
            <h1 className="movie-detail-title">{movie.title}</h1>
            <p className="movie-detail-overview">{movie.overview}</p>
            <p className="movie-detail-meta">
              {movie.release_date}{' · '}{movie.runtime ? `${movie.runtime} min` : ''}{' · '}
              {movie.genres?.map((genre) => genre.name).join(', ')}
            </p>
          </div>
        </div>
      </div>

      {nowPlaying && (
        <div className="movie-player-block" ref={playerRef}>
          <h2 className="movie-player-title">Now Playing: {nowPlaying.label}</h2>
          <video className="movie-player-video" src={nowPlaying.url} controls autoPlay />
        </div>
      )}

      <div className="movie-detail-sources">
        <h2 className="movie-detail-sources-title">Sources</h2>
        {sourcesLoading ? (
          <div className="source-block">
            <div className="skeleton source-skeleton-name" />
            <div className="skeleton source-skeleton-line" />
            <div className="skeleton source-skeleton-line" />
          </div>
        ) : sources.length === 0 ? (
          <p>No compatible movie streams found. Check your addon settings or try again later.</p>
        ) : (
          sources.map((source) => (
            <div key={source.addon_id} className="source-block">
              <h3 className="source-addon-name">{source.addon_name}</h3>
              {source.error ? (
                <p className="source-error">{source.error}</p>
              ) : source.info ? (
                <p className="source-empty">{source.info}</p>
              ) : source.streams.length === 0 ? (
                <p className="source-empty">No streams found from this addon.</p>
              ) : (
                <ul className="source-stream-list">
                  {source.streams.map((stream, index) => {
                    const link = getStreamLink(stream)
                    const label = stream.title || stream.name || 'Unnamed stream'
                    return (
                      <li key={`${source.addon_id}-${index}`} className="source-stream-item">
                        {stream.url && stream.behaviorHints?.notWebReady === true ? (
                          <span className="source-stream-unlinked">{label} · Not playable in browser</span>
                        ) : isPlayableUrl(stream) ? (
                          <button className="source-stream-play" onClick={() => handlePlay(stream, label)}>
                            ▶ {label}
                          </button>
                        ) : link ? (
                          <a href={link} className="source-stream-link" target="_blank" rel="noopener noreferrer">
                            {label}
                          </a>
                        ) : (
                          <span className="source-stream-unlinked">{label}</span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default MovieDetail
