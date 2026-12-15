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

function addonEndpoint(manifestUrl, resourcePath) {
  const url = new URL(manifestUrl)
  const marker = url.pathname.toLowerCase().lastIndexOf('/manifest.json')
  const basePath = marker >= 0 ? url.pathname.slice(0, marker) : url.pathname
  const cleanResourcePath = resourcePath.startsWith('/') ? resourcePath.slice(1) : resourcePath
  url.pathname = `${basePath}/${cleanResourcePath}`
  url.search = ''
  url.hash = ''
  return url.toString()
}
async function fetchAddonJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`Addon request failed (${response.status})`)
  return response.json()
}

// Read the actual catalogue declarations from Cinemeta's manifest, then query
// its Stremio catalogue resource. The returned metas use IMDb IDs.
export async function fetchCinemetaCatalogues() {
  const addon = BUILT_IN_ADDONS.find((item) => item.id === 'builtin-cinemeta')
  const manifest = await fetchAddonManifest(addon.manifestUrl)
  const catalogues = Array.isArray(manifest.catalogs) ? manifest.catalogs : []
  const requested = [
    { type: 'movie', id: 'top', title: 'Popular Movies' },
    { type: 'series', id: 'top', title: 'Popular Series' },
  ]

  return Promise.all(requested.map(async (row) => {
    const declared = catalogues.find((catalog) =>
      catalog.type === row.type && catalog.id === row.id
    )
    if (!declared) return { ...row, items: [], error: 'Catalogue is not declared by Cinemeta.' }

    const data = await fetchAddonJson(addonEndpoint(
      addon.manifestUrl,
      `catalog/${encodeURIComponent(row.type)}/${encodeURIComponent(row.id)}.json`
    ))
    return {
      ...row,
      items: Array.isArray(data.metas) ? data.metas : [],
    }
  }))
}

function supportsStreams(manifest, type) {
  const resources = Array.isArray(manifest.resources) ? manifest.resources : []
  const hasStream = resources.some((resource) =>
    resource === 'stream' || resource?.name === 'stream'
  )
  const types = Array.isArray(manifest.types) ? manifest.types : []
  return hasStream && (types.length === 0 || types.includes(type))
}

export async function fetchAddonStreams(type, imdbId) {
  const installed = [...BUILT_IN_ADDONS, ...getUserAddons()]
  return Promise.all(installed.map(async (addon) => {
    try {
      const manifest = await fetchAddonManifest(addon.manifestUrl)
      if (!supportsStreams(manifest, type)) {
        return {
          addon_id: addon.id,
          addon_name: manifest.name,
          streams: [],
          info: `This addon does not provide ${type} streams.`,
        }
      }
      const data = await fetchAddonJson(addonEndpoint(
        addon.manifestUrl,
        `stream/${encodeURIComponent(type)}/${encodeURIComponent(imdbId)}.json`
      ))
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
}

export function fetchMovieStreams(imdbId) {
  return fetchAddonStreams('movie', imdbId)
}
