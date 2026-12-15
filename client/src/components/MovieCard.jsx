import { Link } from 'react-router-dom'

const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w342'

function MovieCard({ movie }) {
  const posterUrl = movie.poster
    || (movie.poster_path ? `${TMDB_IMAGE_BASE}${movie.poster_path}` : null)
  const title = movie.title || movie.name || 'Untitled'
  const isImdbId = typeof movie.id === 'string' && movie.id.startsWith('tt')
  const destination = isImdbId
    ? `/title/${movie.type || 'movie'}/${encodeURIComponent(movie.id)}`
    : `/movie/${movie.id}`

  return (
    <Link to={destination} className="movie-card">
      <div className="movie-card-frame">
        {posterUrl ? (
          <img src={posterUrl} alt={title} className="movie-card-poster" loading="lazy" />
        ) : (
          <div className="movie-card-placeholder">No Image</div>
        )}
        <div className="movie-card-perforations movie-card-perforations-left" />
        <div className="movie-card-perforations movie-card-perforations-right" />
      </div>
      <p className="movie-card-title">{title}</p>
    </Link>
  )
}

export default MovieCard
