// Addon responses are untrusted. Never use a provider's native-only URL as an
// external fallback, replay requested headers, or route streams through a proxy.
function asHttpsUrl(value) {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname && !url.username && !url.password ? url : null
  } catch {
    return null
  }
}

export function getPlaybackAction(stream) {
  const media = asHttpsUrl(stream?.url)
  const external = asHttpsUrl(stream?.externalUrl)
  const hints = stream?.behaviorHints
  const requiresNative = hints?.notWebReady === true ||
    Object.keys(hints?.proxyHeaders?.request || {}).length > 0 ||
    Object.keys(hints?.proxyHeaders?.response || {}).length > 0

  if (media && !requiresNative) return { kind: 'inline', url: media.href }
  if (external) return { kind: 'external', url: external.href }
  if (requiresNative) {
    return { kind: 'unavailable', reason: 'Not playable in browser. Choose another source.' }
  }
  if (stream?.infoHash || stream?.ytId) {
    return { kind: 'unavailable', reason: 'This source does not provide a direct browser video.' }
  }
  return { kind: 'unavailable', reason: 'No compatible HTTPS video or external link.' }
}

export function getPlaybackError(code) {
  const messages = {
    1: 'Playback stopped before the video could start.',
    2: 'The video host did not send media. Retry or choose another source.',
    3: 'This browser could not decode the video. Choose another source.',
    4: 'This browser cannot play the source or its format. Choose another source.',
  }
  return messages[code] || 'The video could not start. Retry or choose another source.'
}
