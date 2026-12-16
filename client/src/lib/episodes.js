export function getSeriesEpisodes(videos) {
  if (!Array.isArray(videos)) return []
  const seen = new Set()
  return videos.flatMap((video) => {
    if (typeof video?.id !== 'string' || !video.id.trim() || seen.has(video.id)) return []
    seen.add(video.id)
    const title = typeof video.title === 'string' ? video.title.trim() : ''
    const numbered = Number.isInteger(video.season) && Number.isInteger(video.episode)
    const number = numbered ? `S${video.season} E${video.episode}` : ''
    return [{ id: video.id, label: [number, title].filter(Boolean).join(' · ') || `Episode ${seen.size}` }]
  })
}
