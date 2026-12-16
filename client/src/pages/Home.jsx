import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import MovieRow from '../components/MovieRow.jsx'
import MovieCardSkeleton from '../components/MovieCardSkeleton.jsx'
import { fetchCinemetaCatalogues } from '../lib/addons.js'
import '../styles/home.css'

function SkeletonRow({ title }) {
  return (
    <section className="movie-row">
      <h2 className="movie-row-title">{title}</h2>
      <div className="movie-row-scroll">
        {Array.from({ length: 7 }).map((_, i) => <MovieCardSkeleton key={i} />)}
      </div>
    </section>
  )
}

function Home() {
  const [attempt, setAttempt] = useState(0)
  const [completed, setCompleted] = useState(null)
  const current = completed?.attempt === attempt ? completed : null
  const loading = !current
  const catalogues = current?.catalogues || []
  const error = current?.error || ''

  useEffect(() => {
    let active = true
    async function loadCatalogues() {
      try {
        const rows = await fetchCinemetaCatalogues()
        if (!active) return
        setCompleted({
          attempt,
          catalogues: rows,
          error: rows.every((row) => row.items.length === 0)
            ? 'The catalogue is taking a break. Try again in a moment.'
            : '',
        })
      } catch (err) {
        if (active) {
          setCompleted({ attempt, catalogues: [], error: err.message || 'We could not reach the discovery service.' })
        }
      }
    }
    loadCatalogues()
    return () => { active = false }
  }, [attempt])

  return (
    <main className="home-page">
      <section className="home-welcome">
        <div className="home-welcome-copy">
          <span className="home-eyebrow">A better way to find your next watch</span>
          <h1 className="home-title">Your next story<br /><span>starts here.</span></h1>
          <p className="home-description">
            Explore films and series, find a source, and settle in. Your library is ready when you are.
          </p>
          <div className="home-actions">
            <a className="home-primary-action" href="#discover">Explore titles <span aria-hidden="true">↘</span></a>
            <Link className="home-secondary-action" to="/addons">Personalise sources</Link>
          </div>
        </div>
        <div className="home-welcome-art" aria-hidden="true">
          <div className="home-art-orbit home-art-orbit-one" />
          <div className="home-art-orbit home-art-orbit-two" />
          <div className="home-art-core"><span>D</span></div>
          <span className="home-art-caption">DISCOVER · WATCH · REPEAT</span>
        </div>
      </section>

      <section id="discover" className="home-discovery">
        <div className="home-section-heading">
          <div>
            <span className="home-eyebrow">Picked for your screen</span>
            <h2>Discover</h2>
          </div>
          <span className="home-section-note">Fresh catalogue from Cinemeta</span>
        </div>

        {loading ? (
          <>
            <SkeletonRow title="Popular Movies" />
            <SkeletonRow title="Popular Series" />
          </>
        ) : (
          <>
            {error && (
              <div className="catalogue-state" role="status">
                <div><strong>Discovery is unavailable</strong><p>{error}</p></div>
                <button type="button" onClick={() => setAttempt((value) => value + 1)}>Try again</button>
              </div>
            )}
            {catalogues.map((row) => (
              <div key={`${row.type}-${row.id}`}>
                {row.error && row.items.length === 0 ? (
                  <div className="catalogue-row-error"><h2>{row.title}</h2><p>{row.error}</p></div>
                ) : (
                  <MovieRow
                    title={row.title}
                    movies={row.items.map((meta) => ({
                      ...meta,
                      title: meta.name,
                      type: meta.type || row.type,
                    }))}
                  />
                )}
              </div>
            ))}
          </>
        )}
      </section>
    </main>
  )
}

export default Home
