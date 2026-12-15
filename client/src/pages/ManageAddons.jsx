import { useEffect, useState } from 'react'
import {
  BUILT_IN_ADDONS,
  fetchAddonManifest,
  getUserAddons,
  isValidManifestUrl,
  saveUserAddons,
} from '../lib/addons.js'
import '../styles/manageaddons.css'

function ManageAddons() {
  const [addons, setAddons] = useState([])
  const [loading, setLoading] = useState(true)
  const [manifestUrl, setManifestUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [removingUrl, setRemovingUrl] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true

    async function loadAddons() {
      const saved = getUserAddons()
      const custom = await Promise.all(saved.map(async (addon) => {
        try {
          const manifest = await fetchAddonManifest(addon.manifestUrl)
          return { ...addon, name: manifest.name, description: manifest.description || '', resources: manifest.resources || [] }
        } catch {
          return { ...addon, name: addon.name || new URL(addon.manifestUrl).hostname, unavailable: true }
        }
      }))
      if (active) {
        setAddons(custom)
        setLoading(false)
      }
    }

    loadAddons()
    return () => { active = false }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    const url = manifestUrl.trim()
    setError('')
    setNotice('')

    if (!isValidManifestUrl(url)) {
      setError('Enter a secure HTTPS URL ending in /manifest.json.')
      return
    }
    if ([...BUILT_IN_ADDONS, ...getUserAddons()].some((addon) => addon.manifestUrl === url)) {
      setError('This addon is already installed.')
      return
    }

    setSubmitting(true)
    try {
      const manifest = await fetchAddonManifest(url)
      const next = [...getUserAddons(), {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: manifest.name,
        description: manifest.description || '',
        manifestUrl: url,
      }]
      saveUserAddons(next)
      setAddons((current) => [...current, next[next.length - 1]])
      setManifestUrl('')
      setNotice(`${manifest.name} added to this browser.`)
    } catch (err) {
      setError(err.message || 'Could not install this addon. Check its URL and browser access.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleRemove(addon) {
    setRemovingUrl(addon.manifestUrl)
    const next = getUserAddons().filter((item) => item.manifestUrl !== addon.manifestUrl)
    saveUserAddons(next)
    setAddons((current) => current.filter((item) => item.manifestUrl !== addon.manifestUrl))
    setRemovingUrl(null)
  }

  return (
    <main className="addons-page">
      <h1 className="addons-title">Manage Addons</h1>
      <p className="addons-intro">DAMN includes two shared addons. You can add personal addons below; they are saved only in this browser.</p>

      <section className="addons-section" aria-labelledby="builtin-addons-title">
        <h2 id="builtin-addons-title" className="addons-section-title">Included with DAMN</h2>
        <div className="addons-list">
          {BUILT_IN_ADDONS.map((addon) => (
            <article className="addon-card" key={addon.id}>
              <div className="addon-card-info">
                <h3 className="addon-card-name">{addon.name}</h3>
                <p className="addon-card-meta">Built-in · Available to everyone</p>
                <p className="addon-card-url">{addon.manifestUrl}</p>
              </div>
              <span className="addon-permanent-label">Permanent</span>
            </article>
          ))}
        </div>
      </section>

      <section className="addons-section" aria-labelledby="personal-addons-title">
        <h2 id="personal-addons-title" className="addons-section-title">Your addons</h2>
        <form className="addons-form" onSubmit={handleSubmit}>
          <input
            type="url"
            className="addons-input"
            placeholder="https://example.com/manifest.json"
            value={manifestUrl}
            onChange={(event) => setManifestUrl(event.target.value)}
            disabled={submitting}
            aria-label="Addon manifest URL"
          />
          <button type="submit" className="addons-submit" disabled={submitting}>
            {submitting ? 'Checking...' : 'Add Addon'}
          </button>
        </form>
        <p className="addons-help">Use a Stremio-compatible HTTPS manifest URL. Addons are stored locally and won't follow you to another browser or device.</p>

        {error && <p className="addons-error" role="alert">{error}</p>}
        {notice && <p className="addons-notice" role="status">{notice}</p>}

        {loading ? (
          <p className="addons-empty">Loading your addons...</p>
        ) : addons.length === 0 ? (
          <p className="addons-empty">You haven't added any personal addons.</p>
        ) : (
          <div className="addons-list">
            {addons.map((addon) => (
              <article className="addon-card" key={addon.id}>
                <div className="addon-card-info">
                  <h3 className="addon-card-name">{addon.name}</h3>
                  {addon.description && <p className="addon-card-description">{addon.description}</p>}
                  <p className="addon-card-url">{addon.manifestUrl}</p>
                  {addon.unavailable && <p className="addons-warning">Manifest currently unavailable. It remains saved.</p>}
                </div>
                <button
                  className="addon-card-remove"
                  onClick={() => handleRemove(addon)}
                  disabled={removingUrl === addon.manifestUrl}
                  type="button"
                >
                  Remove
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

export default ManageAddons
