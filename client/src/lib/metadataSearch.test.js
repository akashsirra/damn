import assert from 'node:assert/strict'
import test from 'node:test'
import { searchMetadata } from './metadataSearch.js'

const manifest = { catalogs: [
  { id: 'top', type: 'movie', extra: [{ name: 'search' }] },
  { id: 'top', type: 'series', extraSupported: ['search'] },
  { id: 'unrelated', type: 'movie', extra: [{ name: 'search' }] },
] }
const ok = (value) => Response.json(value)
const unavailable = () => new Response('', { status: 503 })

test('searches only declared official catalogues and safely encodes the title', async () => {
  const calls = []
  const result = await searchMetadata(' A&B / 100% ', { fetcher: async (url) => {
    calls.push(url)
    if (url.endsWith('/manifest.json')) return ok(manifest)
    if (url.includes('/movie/')) return ok({ metas: [
      { id: 'tt0001', name: ' Movie ', poster: 'https://example.test/poster.jpg' },
      { id: 'tt0001', name: 'Duplicate' },
      { id: 'oops', name: 'Incorrect ID' },
    ] })
    return ok({ metas: [{ id: 'tt0002', name: 'Series', poster: 'http://example.test/blocked.jpg' }] })
  } })
  assert.deepEqual(result, [
    { id: 'tt0001', title: 'Movie', type: 'movie', poster: 'https://example.test/poster.jpg' },
    { id: 'tt0002', title: 'Series', type: 'series', poster: undefined },
  ])
  assert.deepEqual(calls.map((url) => new URL(url).pathname), [
    '/manifest.json',
    '/catalog/movie/top/search=A%26B%20%2F%20100%25.json',
    '/catalog/series/top/search=A%26B%20%2F%20100%25.json',
  ])
  assert.ok(calls.every((url) => new URL(url).hostname === 'v3-cinemeta.strem.io'))
})

test('does not need the legacy backend if a declared catalog returns no results', async () => {
  let calls = 0
  const items = await searchMetadata('Nothing', { fetcher: async (url) => {
    calls++
    if (url.endsWith('/manifest.json')) return ok(manifest)
    if (url.includes('/movie/')) return ok({ metas: [] })
    return unavailable()
  } })
  assert.deepEqual(items, [])
  assert.equal(calls, 3)
})

test('keeps legacy movie search available when all official catalogues are unavailable', async () => {
  const calls = []
  const result = await searchMetadata('A+B', { fetcher: async (url) => {
    calls.push(url)
    if (url.endsWith('/manifest.json')) return ok(manifest)
    if (url.includes('/catalog/')) return unavailable()
    return ok({ results: [{ id: 404, title: 'Legacy movie' }, { id: 'not-a-number' }] })
  } })
  assert.deepEqual(result, [{ id: 404, title: 'Legacy movie' }])
  assert.equal(new URL(calls.at(-1)).searchParams.get('query'), 'A+B')
  assert.equal(new URL(calls.at(-1)).pathname, '/api/tmdb/search')
})

test('does not call a fallback after optional caller cancellation', async () => {
  const controller = new AbortController()
  let calls = 0
  await assert.rejects(searchMetadata('Cancelled', {
    signal: controller.signal,
    fetcher: async () => {
      calls++
      controller.abort()
      throw controller.signal.reason
    },
  }), { name: 'AbortError' })
  assert.equal(calls, 1)
})
