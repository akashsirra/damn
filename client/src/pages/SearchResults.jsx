import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import MovieCard from '../components/MovieCard.jsx'
import MovieCardSkeleton from '../components/MovieCardSkeleton.jsx'
import '../styles/searchresults.css'

function SearchQuery({ query }) {
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(Boolean(query))

  useEffect(() => {
    if (!query) return undefined
    const controller = new AbortController()
    async function fetchResults() {
      try {
        const res = await fetch(
          `https://damn-server.onrender.com/api/tmdb/search?query=${encodeURIComponent(query)}`,
          { signal: controller.signal }
        )
        if (!res.ok) throw new Error(`Search request failed (${res.status})`)
        const data = await res.json()
        if (!controller.signal.aborted) setResults(Array.isArray(data.results) ? data.results : [])
      } catch (err) {
        if (!controller.signal.aborted) console.error('Failed to fetch search results', err)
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
      ) : results.length === 0 ? (
        <p className="search-empty">No movies found.</p>
      ) : (
        <div className="search-grid">
          {results.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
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
