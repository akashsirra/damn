import { getPlaybackAction } from '../lib/playback.js'

export default function StreamOption({ stream, onPlay }) {
  const label = stream?.title || stream?.name || 'Unnamed stream'
  const action = getPlaybackAction(stream)
  if (action.kind === 'inline') {
    return (
      <button type="button" className="source-stream-play" onClick={() => onPlay(action.url, label)}>
        <span aria-hidden="true">▶</span> Play {label}
      </button>
    )
  }
  if (action.kind === 'external') {
    return <a href={action.url} className="source-stream-link" target="_blank" rel="noopener noreferrer">Open {label} on provider <span aria-hidden="true">↗</span></a>
  }
  return (
    <span className="source-stream-unlinked">
      {label}<span className="source-stream-note">{action.reason}</span>
    </span>
  )
}
