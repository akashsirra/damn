const test = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const express = require('express')
const register = require('../routes/legacyAddonCompatibility')

test('legacy clients get empty reads, retired writes, and no change to unrelated APIs', async () => {
  const app = express()
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
  register(app)
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    for (const path of ['/api/addons', '/api/streams/tt1234567']) {
      const response = await fetch(base + path)
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('cache-control'), 'no-store')
      assert.deepEqual(await response.json(), [])
    }
    for (const [method, path] of [['POST', '/api/addons'], ['DELETE', '/api/addons/42']]) {
      const response = await fetch(base + path, { method })
      assert.equal(response.status, 410)
      assert.match((await response.json()).error, /Update DAMN/)
    }
    assert.equal((await fetch(base + '/api/streams/invalid')).status, 400)
    assert.deepEqual(await (await fetch(base + '/api/health')).json(), { status: 'ok' })
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
})
