import { useState } from 'react'
import StreamPlayer from '../components/StreamPlayer.jsx'
import '../styles/manageaddons.css'
import '../styles/moviedetail.css'

export default function PlaybackCheck() {
  const [playing, setPlaying] = useState(false)
  const sample = new URL(`${import.meta.env.BASE_URL}playback-sample.mp4`, window.location.origin).href

  return (
    <main className="addons-page">
      <header className="addons-header">
        <span className="addons-eyebrow">Player diagnostics</span>
        <h1 className="addons-title">Playback check</h1>
        <p className="addons-intro">
          Play a three-second silent test clip served by DAMN. This checks your browser’s video player
          without contacting providers or changing your addons.
        </p>
      </header>
      <section className="addons-section" aria-label="Built-in test video">
        {playing
          ? <StreamPlayer url={sample} label="Built-in test video" onClose={() => setPlaying(false)} />
          : <button type="button" className="addons-submit" onClick={() => setPlaying(true)}>Play test video</button>}
      </section>
      <p className="addons-footnote">
        If this clip plays and a provider video does not, the provider may need a different format or player.
      </p>
    </main>
  )
}
