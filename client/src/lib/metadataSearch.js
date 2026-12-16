import { BUILT_IN_ADDONS } from './addons.js'

const CINEMETA = new URL(BUILT_IN_ADDONS.find((addon) => addon.id === 'builtin-cinemeta').manifestUrl)
const LEGACY_BE = 'https://damn-server.onrender.com'

async function getJson(url, fetcher, callerSignal, timeLimit) {
  const timeout = AbortSignal.timeout(timeLimit)
  const signal = callerSignal ? AbortSignal.any([callerSignal, timeout]) : timeout
  const response = await fetcher(url.href, { signal, headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error(`Search request failed (${response.status})`)
  return response.json()
}

function declaresSearch(catalog) {
  return catalog?.id === 'top' && ['movie', 'series'].includes(catalog.type) &&
    (Array.isArray(catalog.extra) && catalog.extra.some((entry) => entry?.name === 'search') ||
      Array.isArray(catalog.extraSupported) && catalog.extraSupported.includes('search'))
}

function toCards(items, type) {
  const seen = new Set()
  return items.flatMap((item) => {
    if (typeof item?.id !== 'string' || !/^tt\d+$/.test(item.id) ||
        typeof item.name !== 'string' || !item.name.trim() || seen.has(item.id)) return []
    seen.add(item.id)
    let poster
    try {
      const url = new URL(item.poster)
      if (url.protocol === 'https:' && !url.username && !url.password) poster = url.href
    } catch {
      // The existing movie card handles missing images.
    }
    return [{ id: item.id, title: item.name.trim(), type, poster }]
  })
}

export async function searchMetadata(rawQuery, { signal, fetcher = fetch, legacyBase = LEGACY_BE } = {}) {
  const query = Array.from(rawQuery.trim()).slice(0, 120).join('')
  if (!query) return []
  signal?.throwIfAborted()

  try {
    const manifest = await getJson(CINEMETA, fetcher, signal, 4500)
    const catalogues = Array.isArray(manifest.catalogs) ? manifest.catalogs.filter(declaresSearch) : []
    const types = [...new Set(catalogues.map((catalogue) => catalogue.type))]
    if (!types.length) throw new Error('Cinemeta does not advertise search.')
    const outcomes = await Promise.allSettled(types.map(async (type) => {
      const url = new URL(`catalog/${type}/top/search=${encodeURIComponent(query)}.json`, CINEMETA)
      const data = await getJson(url, fetcher, signal, 4500)
      if (!Array.isArray(data?.metas)) throw new Error('Invalid Cinemeta search response.')
      return toCards(data.metas, type)
    }))
    signal?.throwIfAborted()
    const successes = outcomes.filter((outcome) => outcome.status === 'fulfilled')
    // Zero results are valid. Use the legacy backend only if no catalogue responded.
    if (successes.length) return successes.flatMap((result) => result.value)
  } catch {
    signal?.throwIfAborted()
  }

  const fallback = new URL(`${legacyBase.replace(/\/+$/, '')}/api/tmdb/search`)
  fallback.searchParams.set('query', query)
  const data = await getJson(fallback, fetcher, signal, 8000)
  if (!Array.isArray(data?.results)) throw new Error('Invalid legacy search response.')
  return data.results.filter((item) => Number.isInteger(item?.id) && item.id > 0)
}
