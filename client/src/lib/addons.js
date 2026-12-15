export const BUILT_IN_ADDONS = [
  {
    id: 'builtin-cinemeta',
    name: 'Cinemeta',
    manifestUrl: 'https://v3-cinemeta.strem.io/manifest.json',
    permanent: true,
  },
  {
    id: 'builtin-cncverse',
    name: 'CNCVerse',
    manifestUrl: 'https://cncverse.dpdns.org/u/p_0w1h8kl2m1r1eu/manifest.json',
    permanent: true,
  },
]

const STORAGE_KEY = 'damn.user-addons.v1'
const REQUEST_TIMEOUT_MS = 12000

export function getUserAddons() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(value)
      ? value.filter((addon) => addon && typeof addon.manifestUrl === 'string')
      : []
  } catch {
    return []
  }
}

export function saveUserAddons(addons) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(addons))
}

export function isValidManifestUrl(value) {
  try {
    const url = new URL(value)
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !['localhost', '127.0.0.1', '0.0.0.0', '[::1]'].includes(url.hostname.toLowerCase()) &&
      url.pathname.endsWith('/manifest.json')
    )
  } catch {
    return false
  }
}

export async function fetchAddonManifest(manifestUrl) {
  const response = await fetch(manifestUrl, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`Manifest request failed (${response.status})`)
  const manifest = await response.json()
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest) ||
      typeof manifest.name !== 'string' || !manifest.name.trim()) {
    throw new Error('This URL did not return a valid Stremio addon manifest')
  }
  return manifest
}

function supportsMovieStreams(manifest) {
  const resources = Array.isArray(manifest.resources) ? manifest.resources : []
  const hasStream = resources.some((resource) =>
    resource === 'stream' || resource?.name === 'stream'
  )
  const types = Array.isArray(manifest.types) ? manifest.types : []
  return hasStream && (types.length === 0 || types.includes('movie'))
}

function makeStreamUrl(manifestUrl, imdbId) {
  const url = new URL(manifestUrl)
  const basePath = url.pathname.replace(/\/manifest\.json\/?$/i, '').replace(/\/$/, '')
  url.pathname = `${basePath}/stream/movie/${encodeURIComponent(imdbId)}.json`
  url.search = ''
  url.hash = ''
  return url.toString()
}

export async function fetchMovieStreams(imdbId) {
  const installed = [
    ...BUILT_IN_ADDONS,
    ...getUserAddons(),
  ]

  const results = await Promise.all(installed.map(async (addon) => {
    try {
      const manifest = await fetchAddonManifest(addon.manifestUrl)
      if (!supportsMovieStreams(manifest)) {
        return {
          addon_id: addon.id,
          addon_name: manifest.name,
          streams: [],
          info: 'This addon does not provide movie streams.',
        }
      }

      const response = await fetch(makeStreamUrl(addon.manifestUrl, imdbId), {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })
      if (!response.ok) throw new Error(`Stream request failed (${response.status})`)
      const data = await response.json()
      return {
        addon_id: addon.id,
        addon_name: manifest.name,
        streams: Array.isArray(data.streams) ? data.streams : [],
      }
    } catch (error) {
      return {
        addon_id: addon.id,
        addon_name: addon.name,
        streams: [],
        error: error.name === 'TimeoutError'
          ? 'Addon request timed out.'
          : error.message || 'Could not connect to this addon (it may block browser requests).',
      }
    }
  }))

  return results
}
