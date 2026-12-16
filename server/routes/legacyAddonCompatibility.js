function retired(_req, res) {
  res.set('Cache-Control', 'no-store')
  return res.status(410).json({
    error: 'Shared addons are retired. Update DAMN to manage personal providers in this browser.',
  })
}

function emptyList(_req, res) {
  res.set('Cache-Control', 'no-store')
  return res.json([])
}

module.exports = function registerLegacyAddonCompatibility(app) {
  app.get('/api/addons', emptyList)
  app.get('/api/streams/:imdbId', (req, res) => {
    if (!/^tt\d+$/.test(req.params.imdbId)) {
      return res.status(400).json({ error: 'Invalid IMDb ID' })
    }
    return emptyList(req, res)
  })
  app.use(['/api/addons', '/api/streams'], retired)
}
