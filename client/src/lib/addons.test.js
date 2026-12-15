import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILT_IN_ADDONS, isValidManifestUrl } from './addons.js'

test('Cinemeta and HomelabX are the permanent built-in addons', () => {
  assert.deepEqual(BUILT_IN_ADDONS.map((addon) => addon.manifestUrl), [
    'https://v3-cinemeta.strem.io/manifest.json',
    'https://mg.homelabx.qzz.io/manifest.json',
  ])
  assert.ok(BUILT_IN_ADDONS.every((addon) => addon.permanent))
  assert.equal(BUILT_IN_ADDONS.some((addon) => /cncverse/i.test(addon.manifestUrl)), false)
})

test('accepts secure Stremio manifest URLs', () => {
  assert.equal(isValidManifestUrl('https://example.com/manifest.json'), true)
  assert.equal(isValidManifestUrl('https://addons.example/path/manifest.json'), true)
})

test('rejects insecure, malformed, and non-manifest URLs', () => {
  assert.equal(isValidManifestUrl('http://example.com/manifest.json'), false)
  assert.equal(isValidManifestUrl('javascript:alert(1)'), false)
  assert.equal(isValidManifestUrl('https://example.com/'), false)
  assert.equal(isValidManifestUrl('https://user:pass@example.com/manifest.json'), false)
  assert.equal(isValidManifestUrl('not a url'), false)
})
