import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
      setError('This addon is already part of your setup.')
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
      setNotice(`${manifest.name} is ready in this browser.`)
    } catch (err) {
      setError(err.message || 'Could not add this provider. Check its URL and browser access.')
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
      <header className="addons-header">
        <span className="addons-eyebrow">Your experience, your way</span>
        <h1 className="addons-title">Streaming setup</h1>
        <p className="addons-intro">
          DAMN comes ready to discover titles and find streams. Add more compatible providers whenever you want.
        </p>
      </header>

      <section className="addons-section" aria-labelledby="builtin-addons-title">
        <div className="addons-section-heading">
          <div><span className="addons-kicker">Ready from day one</span><h2 id="builtin-addons-title">Included with DAMN</h2></div>
          <span className="addons-count">2 built-in services</span>
        </div>
        <div className="addons-list">
          {BUILT_IN_ADDONS.map((addon) => (
            <article className="addon-card addon-card-builtin" key={addon.id}>
              <div className="addon-card-mark" aria-hidden="true">{addon.role === 'Discovery' ? '✳' : '▶'}</div>
              <div className="addon-card-info">
                <div className="addon-card-title-line"><h3 className="addon-card-name">{addon.name}</h3><span className="addon-role">{addon.role}</span></div>
                <p className="addon-card-description">{addon.description}</p>
                <p className="addon-card-meta">Included · Always enabled</p>
              </div>
              <span className="addon-permanent-label"><span aria-hidden="true">✓</span> Built in</span>
            </article>
          ))}
        </div>
      </section>

      <section className="addons-section personal-addons-section" aria-labelledby="personal-addons-title">
        <div className="addons-section-heading">
          <div><span className="addons-kicker">Optional extensions</span><h2 id="personal-addons-title">Your providers</h2></div>
        </div>
        <form className="addons-form" onSubmit={handleSubmit}>
          <label className="addons-field-label" htmlFor="addon-manifest">Addon manifest URL</label>
          <div className="addons-form-row">
            <input
              id="addon-manifest"
              type="url"
              className="addons-input"
              placeholder="https://provider.example/manifest.json"
              value={manifestUrl}
              onChange={(event) => setManifestUrl(event.target.value)}
              disabled={submitting}
            />
            <button type="submit" className="addons-submit" disabled={submitting}>
              {submitting ? 'Checking provider…' : 'Add provider'}
            </button>
          </div>
        </form>
        <p className="addons-help">Only HTTPS Stremio-compatible manifests are accepted. Personal providers are stored in this browser and are not synced to other devices.</p>
        {error && <p className="addons-error" role="alert">{error}</p>}
        {notice && <p className="addons-notice" role="status">{notice}</p>}

        {loading ? <p className="addons-empty">Loading your providers…</p> : addons.length === 0 ? (
          <div className="addons-empty-card"><span aria-hidden="true">＋</span><div><strong>No personal providers yet</strong><p>Your built-in services are ready. Add a provider here if you want more sources.</p></div></div>
        ) : (
          <div className="addons-list">
            {addons.map((addon) => (
              <article className="addon-card" key={addon.id}>
                <div className="addon-card-info">
                  <h3 className="addon-card-name">{addon.name}</h3>
                  {addon.description && <p className="addon-card-description">{addon.description}</p>}
                  <p className="addon-card-meta">{addon.manifestUrl}</p>
                  {addon.unavailable && <p className="addons-warning">Provider currently unavailable. It remains saved.</p>}
                </div>
                <button className="addon-card-remove" onClick={() => handleRemove(addon)} disabled={removingUrl === addon.manifestUrl} type="button">Remove</button>
              </article>
            ))}
          </div>
        )}
      </section>
      <p className="addons-footnote">DAMN does not host catalogue media. Availability and playback depend on the providers you choose. <Link to="/playback-check">Run a playback check</Link></p>
    </main>
  )
}

export default ManageAddons
