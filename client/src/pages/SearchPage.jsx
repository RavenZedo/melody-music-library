import {
  ChevronLeft,
  ChevronRight,
  Database,
  Info,
  Play,
  Search,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import LoadingState from '../components/LoadingState'
import SearchBar from '../components/SearchBar'
import SongCard from '../components/SongCard'
import { useDebounce } from '../hooks/useDebounce'
import { usePlayer } from '../hooks/usePlayer'
import { getApiErrorMessage } from '../services/api'
import { fetchMusicGenres, searchMusicCatalog } from '../services/musicService'
import { isTrackPlayable } from '../utilities/trackKey'

const PAGE_LIMIT = 20

const SEARCH_MODES = [
  { id: 'all', label: 'All Fields' },
  { id: 'title', label: 'Title' },
  { id: 'artist', label: 'Artist' },
  { id: 'album', label: 'Album' },
]

const SOURCE_FILTERS = [
  { id: 'all', label: 'All Providers' },
  { id: 'jamendo', label: 'Jamendo (Playable)' },
  { id: 'local', label: 'Local Library' },
  { id: 'musicbrainz', label: 'MusicBrainz (Metadata)' },
]

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { playQueue } = usePlayer()
  const { openAddToPlaylist, openSongDetails } = useOutletContext() || {}

  const query = searchParams.get('q') || ''
  const genre = searchParams.get('genre') || 'All'
  const field = searchParams.get('field') || 'all'
  const source = searchParams.get('source') || 'all'
  const page = Math.max(Number.parseInt(searchParams.get('page') || '1', 10) || 1, 1)

  const [playableTracks, setPlayableTracks] = useState([])
  const [metadataTracks, setMetadataTracks] = useState([])
  const [genres, setGenres] = useState([])
  const [providersStatus, setProvidersStatus] = useState(null)
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const debouncedQuery = useDebounce(query, 320)

  const handleRetry = useCallback(() => {
    setLoading(true)
    setError('')
    setRefreshKey((k) => k + 1)
  }, [])

  useEffect(() => {
    let active = true
    fetchMusicGenres()
      .then((list) => {
        if (active && Array.isArray(list)) {
          setGenres(list)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    const cleanQ = debouncedQuery.trim()
    const params = {
      source,
      page,
      limit: PAGE_LIMIT,
      ...(genre !== 'All' ? { genre } : {}),
    }

    if (cleanQ) {
      if (field === 'title') params.title = cleanQ
      else if (field === 'artist') params.artist = cleanQ
      else if (field === 'album') params.album = cleanQ
      else params.q = cleanQ
    }

    searchMusicCatalog(params)
      .then((data) => {
        if (!active) return
        const returnedTracks = data.tracks || []
        const returnedMeta = data.metadataTracks || []

        if (source === 'musicbrainz') {
          setPlayableTracks([])
          setMetadataTracks(returnedTracks)
        } else {
          setPlayableTracks(returnedTracks.filter(isTrackPlayable))
          const nonPlayable = returnedTracks.filter((item) => !isTrackPlayable(item))
          setMetadataTracks([...nonPlayable, ...returnedMeta])
        }

        setProvidersStatus(data.providers || null)
        setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 })
        setError('')
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Search failed. Please try again.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [debouncedQuery, field, genre, page, source, refreshKey])

  const updateParams = (updates) => {
    setLoading(true)
    setError('')
    const next = {
      q: query,
      genre,
      field,
      source,
      page: 1,
      ...updates,
    }
    const nextParams = new URLSearchParams()
    if (next.q) nextParams.set('q', next.q)
    if (next.genre && next.genre !== 'All') nextParams.set('genre', next.genre)
    if (next.field && next.field !== 'all') nextParams.set('field', next.field)
    if (next.source && next.source !== 'all') nextParams.set('source', next.source)
    if (next.page && next.page > 1) nextParams.set('page', String(next.page))
    setSearchParams(nextParams, { replace: true })
  }

  const handleReset = () => {
    setLoading(true)
    setError('')
    setSearchParams({}, { replace: true })
  }

  const totalDisplayed = playableTracks.length + metadataTracks.length
  const jamendoMessage = providersStatus?.jamendo?.message

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
            Internet-Wide Discovery
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
            Search Music Catalog
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Search Jamendo playable tracks, your local library, and MusicBrainz metadata by title, artist, album, or genre.
          </p>
        </div>

        {playableTracks.length > 0 && (
          <button
            type="button"
            onClick={() => playQueue(playableTracks, 0)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            <Play className="h-4 w-4 fill-zinc-950" />
            Play Results
          </button>
        )}
      </div>

      {/* Search Controls */}
      <div className="space-y-4 rounded-2xl border border-zinc-800/80 bg-[#12151a] p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchBar
            value={query}
            onChange={(value) => updateParams({ q: value, page: 1 })}
            placeholder={`Search by ${field === 'all' ? 'song title, artist, album, or keyword' : field}...`}
            autoFocus
            className="flex-1"
          />

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="search-field-select" className="sr-only">
              Search field
            </label>
            <select
              id="search-field-select"
              value={field}
              onChange={(event) => updateParams({ field: event.target.value, page: 1 })}
              className="rounded-xl border border-zinc-800 bg-[#0c0f13] px-3 py-2.5 text-xs font-medium text-zinc-200 focus:border-emerald-500 focus:outline-none"
            >
              {SEARCH_MODES.map((mode) => (
                <option key={mode.id} value={mode.id}>
                  {mode.label}
                </option>
              ))}
            </select>

            <label htmlFor="search-source-select" className="sr-only">
              Music provider source
            </label>
            <select
              id="search-source-select"
              value={source}
              onChange={(event) => updateParams({ source: event.target.value, page: 1 })}
              className="rounded-xl border border-zinc-800 bg-[#0c0f13] px-3 py-2.5 text-xs font-medium text-zinc-200 focus:border-emerald-500 focus:outline-none"
            >
              {SOURCE_FILTERS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {genres.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {['All', ...genres].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => updateParams({ genre: item, page: 1 })}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  genre === item
                    ? 'border-emerald-500 bg-emerald-500 text-zinc-950'
                    : 'border-zinc-800 bg-[#0c0f13] text-zinc-300 hover:border-zinc-700 hover:text-white'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>

      {jamendoMessage && !loading && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>{jamendoMessage}</p>
        </div>
      )}

      {loading ? (
        <LoadingState message="Searching across music providers..." />
      ) : error ? (
        <ErrorState title="Search unavailable" message={error} onRetry={handleRetry} />
      ) : totalDisplayed === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching songs found"
          description={
            source === 'musicbrainz'
              ? 'Enter a song title, artist, or album to search MusicBrainz metadata.'
              : 'Try a different keyword, switch provider source, or clear your active genre filter.'
          }
          actionLabel="Clear filters"
          onAction={handleReset}
        />
      ) : (
        <div className="space-y-8">
          {/* Playable Tracks Section */}
          {playableTracks.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-zinc-400">
                  Playable tracks — showing {playableTracks.length}
                  {pagination.total > playableTracks.length
                    ? ` of ${pagination.total.toLocaleString()} results`
                    : ' results'}
                  {debouncedQuery.trim() ? ` for "${debouncedQuery.trim()}"` : ''}
                </p>
              </div>

              <div className="space-y-2">
                {playableTracks.map((song, idx) => (
                  <SongCard
                    key={song.id || song._id}
                    song={song}
                    trackList={playableTracks}
                    variant="row"
                    index={(page - 1) * PAGE_LIMIT + idx}
                    onAddToPlaylist={openAddToPlaylist}
                    onInspect={openSongDetails}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Metadata-Only MusicBrainz Section */}
          {metadataTracks.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-start gap-2.5 rounded-xl border border-zinc-800 bg-[#12151a] px-4 py-3">
                <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100">
                    Metadata Encyclopedia Results (Playback Unavailable)
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    MusicBrainz provides verified artist, album, and recording metadata for commercial and archival releases. Legal audio streaming is unavailable for metadata-only entries.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {metadataTracks.map((song, idx) => (
                  <SongCard
                    key={song.id || `${song.title}-${idx}`}
                    song={song}
                    variant="row"
                    index={idx}
                    onInspect={openSongDetails}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-zinc-800/70 pt-5 sm:flex-row">
              <p className="text-xs text-zinc-400">
                Page <span className="font-semibold text-zinc-200">{pagination.page}</span> of{' '}
                <span className="font-semibold text-zinc-200">{pagination.totalPages}</span> (
                {pagination.total.toLocaleString()} total matches)
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => updateParams({ page: Math.max(1, page - 1) })}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-[#12151a] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!pagination.hasNextPage}
                  onClick={() => updateParams({ page: page + 1 })}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-[#12151a] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
