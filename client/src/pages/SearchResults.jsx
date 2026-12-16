import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import MovieCard from '../components/MovieCard.jsx'
import MovieCardSkeleton from '../components/MovieCardSkeleton.jsx'
import { searchMetadata } from '../lib/metadataSearch.js'
import '../styles/searchresults.css'

function SearchQuery({ query }) {
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(Boolean(query))
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    if (!query) return undefined
    const controller = new AbortController()
    async function fetchResults() {
      try {
        const items = await searchMetadata(query, {
          signal: controller.signal,
          legacyBase: import.meta.env.VITE_API_URL || undefined,
        })
        if (!controller.signal.aborted) setResults(items)
      } catch {
        if (!controller.signal.aborted) setUnavailable(true)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    fetchResults()
    return () => controller.abort()
  }, [query])

  return (
    <div className="search-page">
      <h1 className="search-title">Results for "{query}"</h1>

      {loading ? (
        <div className="search-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <MovieCardSkeleton key={i} />
          ))}
        </div>
      ) : unavailable ? (
        <p className="search-empty" role="status">Search is unavailable right now. Try again shortly.</p>
      ) : results.length === 0 ? (
        <p className="search-empty">No movies or series found.</p>
      ) : (
        <div className="search-grid">
          {results.map((movie) => (
            <MovieCard key={`${movie.type || 'movie'}:${movie.id}`} movie={movie} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function SearchResults() {
  const [searchParams] = useSearchParams()
  const query = searchParams.get('query') || ''
  return <SearchQuery key={query} query={query} />
}
