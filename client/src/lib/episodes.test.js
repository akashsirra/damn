import test from 'node:test'
import assert from 'node:assert/strict'
import { getSeriesEpisodes } from './episodes.js'

test('preserves catalog episode IDs and order, including specials', () => {
  assert.deepEqual(getSeriesEpisodes([
    { id: 'tt99:1:1', season: 1, episode: 1, title: 'Pilot' },
    { id: 'special.custom', season: 0, episode: 3, title: 'Special' },
  ]), [{ id: 'tt99:1:1', label: 'S1 E1 · Pilot' }, { id: 'special.custom', label: 'S0 E3 · Special' }])
})
test('filters invalid and duplicated entries and tolerates missing metadata', () => {
  assert.deepEqual(getSeriesEpisodes(null), [])
  assert.deepEqual(getSeriesEpisodes([null, {}, { id: '  ' }, { id: 'episode-1' }, { id: 'episode-1', title: 'Duplicate' }]), [
    { id: 'episode-1', label: 'Episode 1' },
  ])
})
