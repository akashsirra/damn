import { useEffect, useState } from 'react'
import MovieRow from '../components/MovieRow.jsx'
import MovieCardSkeleton from '../components/MovieCardSkeleton.jsx'
import { fetchCinemetaCatalogues } from '../lib/addons.js'
import '../styles/home.css'

function SkeletonRow({ title }) {
  return (
    <div className="movie-row">
      <h2 className="movie-row-title">{title}</h2>
      <div className="movie-row-scroll">
        {Array.from({ length: 6 }).map((_, i) => <MovieCardSkeleton key={i} />)}
      </div>
    </div>
  )
}

function Home() {
  const [catalogues, setCatalogues] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchCinemetaCatalogues()
      .then((rows) => {
        if (active) {
          setCatalogues(rows)
          if (rows.every((row) => row.items.length === 0)) {
            setError(rows.find((row) => row.error)?.error || 'Cinemeta returned no catalogue entries.')
          }
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load Cinemeta catalogues.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  if (loading) {
    return (
      <div className="home-page">
        <SkeletonRow title="Popular Movies" />
        <SkeletonRow title="Popular Series" />
      </div>
    )
  }

  return (
    <div className="home-page">
      {error && <p className="catalogue-error">Cinemeta catalogue unavailable: {error}</p>}
      {catalogues.map((row) => (
        <MovieRow
          key={`${row.type}-${row.id}`}
          title={row.title}
          movies={row.items.map((meta) => ({
            ...meta,
            title: meta.name,
            type: meta.type || row.type,
          }))}
        />
      ))}
    </div>
  )
}

export default Home
