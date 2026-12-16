import assert from 'node:assert/strict'
import test from 'node:test'
import { getPlaybackAction, getPlaybackError } from './playback.js'

const media = 'https://media.example.test/demo.mp4?access=example'
const external = 'https://publisher.example.test/watch'

test('accepts a direct HTTPS video and preserves the signed query', () => {
  assert.deepEqual(getPlaybackAction({ url: media }), { kind: 'inline', url: media })
})

test('leaves extensionless and native HLS sources to the browser', () => {
  for (const url of ['https://media.example.test/watch/a', 'https://media.example.test/playlist.m3u8']) {
    assert.deepEqual(getPlaybackAction({ url }), { kind: 'inline', url })
  }
})

test('does not play or expose a native-only provider URL', () => {
  const result = getPlaybackAction({ url: media, behaviorHints: { notWebReady: true } })
  assert.equal(result.kind, 'unavailable')
  assert.equal(result.url, undefined)
})

test('does not try to replay provider request or response headers', () => {
  for (const field of ['request', 'response']) {
    const result = getPlaybackAction({ url: media, behaviorHints: { proxyHeaders: { [field]: { 'x-test': 'example' } } } })
    assert.equal(result.kind, 'unavailable')
    assert.equal(result.url, undefined)
  }
})

test('keeps an explicitly supplied HTTPS external URL link-only', () => {
  assert.deepEqual(getPlaybackAction({ externalUrl: external }), { kind: 'external', url: external })
  assert.deepEqual(getPlaybackAction({ url: media, externalUrl: external, behaviorHints: { notWebReady: true } }), { kind: 'external', url: external })
})

test('rejects unsafe URLs in either field and does not construct magnet links', () => {
  for (const url of ['javascript:void(0)', 'data:text/html,x', 'http://media.example.test/a', 'https://name:pass@media.example.test/a', '//media.example.test/a']) {
    assert.equal(getPlaybackAction({ url }).kind, 'unavailable')
    assert.equal(getPlaybackAction({ externalUrl: url }).kind, 'unavailable')
  }
  assert.equal(getPlaybackAction({ infoHash: 'abc' }).kind, 'unavailable')
  assert.equal(getPlaybackAction(null).kind, 'unavailable')
})

test('reports decode and unsupported-media errors distinctly', () => {
  assert.match(getPlaybackError(3), /decode/)
  assert.match(getPlaybackError(4), /format/)
})
