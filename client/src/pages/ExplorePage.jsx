import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Globe,
  HardDrive,
  LayoutGrid,
  List,
  Play,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import LoadingState from '../components/LoadingState'
import SongCard from '../components/SongCard'
import { usePlayer } from '../hooks/usePlayer'
import { getApiErrorMessage } from '../services/api'
import {
  fetchMusicGenres,
  fetchTrendingMusic,
  searchMusicCatalog,
} from '../services/musicService'
import { isTrackPlayable } from '../utilities/trackKey'

const PAGE_LIMIT = 20

const FEED_TABS = [
  { id: 'trending', label: 'Trending Worldwide', icon: Flame },
  { id: 'all', label: 'All Playable', icon: Globe },
  { id: 'local', label: 'Local Library', icon: HardDrive },
]

export default function ExplorePage() {
  const { playQueue } = usePlayer()
  const { openAddToPlaylist, openSongDetails } = useOutletContext() || {}
  const [searchParams, setSearchParams] = useSearchParams()

  const initialGenre = searchParams.get('genre') || 'All'

  const [activeTab, setActiveTab] = useState('trending')
  const [songs, setSongs] = useState([])
  const [genres, setGenres] = useState([])
  const [selectedGenre, setSelectedGenre] = useState(initialGenre)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 })
  const [notice, setNotice] = useState('')
  const [viewMode, setViewMode] = useState('grid')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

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
    const genreParam = selectedGenre !== 'All' ? selectedGenre : undefined

    const request =
      activeTab === 'trending'
        ? fetchTrendingMusic({ page, limit: PAGE_LIMIT, genre: genreParam })
        : searchMusicCatalog({
            source: activeTab,
            page,
            limit: PAGE_LIMIT,
            genre: genreParam,
          })

    request
      .then((result) => {
        if (!active) return
        setSongs(result.tracks || [])
        setPagination(result.pagination || { page: 1, total: 0, totalPages: 1 })
        setNotice(result.notice || result?.providers?.jamendo?.message || '')
        setError('')
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load music catalog'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [activeTab, page, selectedGenre, refreshKey])

  const handleTabSelect = (tabId) => {
    setLoading(true)
    setError('')
    setActiveTab(tabId)
    setPage(1)
  }

  const handleGenreSelect = (genre) => {
    setLoading(true)
    setError('')
    setSelectedGenre(genre)
    setPage(1)
    const nextParams = new URLSearchParams(searchParams)
    if (genre !== 'All') {
      nextParams.set('genre', genre)
    } else {
      nextParams.delete('genre')
    }
    setSearchParams(nextParams, { replace: true })
  }

  const handlePageChange = (nextPage) => {
    setLoading(true)
    setError('')
    setPage(nextPage)
  }

  const playableSongs = songs.filter(isTrackPlayable)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
            Music Discovery
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
            Explore Catalog
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Stream popular Jamendo Creative Commons releases and local demo tracks by genre.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {playableSongs.length > 0 && (
            <button
              type="button"
              onClick={() => playQueue(playableSongs, 0)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-zinc-950" />
              Play Page
            </button>
          )}

          <div className="flex rounded-xl border border-zinc-800 bg-[#12151a] p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-lg p-1.5 transition ${
                viewMode === 'grid'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('row')}
              aria-label="List view"
              className={`rounded-lg p-1.5 transition ${
                viewMode === 'row'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Source Tabs */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Catalog source">
        {FEED_TABS.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabSelect(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                isActive
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400'
                  : 'border-zinc-800 bg-[#12151a] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Genre Filters */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by genre">
        {['All', ...genres].map((genre) => {
          const active = selectedGenre === genre
          return (
            <button
              key={genre}
              type="button"
              onClick={() => handleGenreSelect(genre)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'border-emerald-500 bg-emerald-500 text-zinc-950'
                  : 'border-zinc-800 bg-[#12151a] text-zinc-300 hover:border-zinc-700 hover:text-white'
              }`}
            >
              {genre}
            </button>
          )
        })}
      </div>

      {notice && !loading && !error && (
        <div className="rounded-xl border border-zinc-800 bg-[#12151a] px-4 py-2.5 text-xs text-zinc-400">
          {notice}
        </div>
      )}

      {loading ? (
        <LoadingState message="Loading music catalog..." />
      ) : error ? (
        <ErrorState title="Could not load catalog" message={error} onRetry={handleRetry} />
      ) : songs.length === 0 ? (
        <EmptyState
          title="No tracks found"
          description="Try selecting another genre filter or switching catalog source."
          actionLabel={selectedGenre !== 'All' ? 'Show all genres' : undefined}
          onAction={selectedGenre !== 'All' ? () => handleGenreSelect('All') : undefined}
        />
      ) : (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {songs.map((song) => (
                <SongCard
                  key={song.id || song._id}
                  song={song}
                  trackList={songs}
                  onAddToPlaylist={openAddToPlaylist}
                  onInspect={openSongDetails}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {songs.map((song, idx) => (
                <SongCard
                  key={song.id || song._id}
                  song={song}
                  trackList={songs}
                  variant="row"
                  index={(page - 1) * PAGE_LIMIT + idx}
                  onAddToPlaylist={openAddToPlaylist}
                  onInspect={openSongDetails}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-zinc-800/70 pt-5 sm:flex-row">
              <p className="text-xs text-zinc-400">
                Page <span className="font-semibold text-zinc-200">{pagination.page}</span> of{' '}
                <span className="font-semibold text-zinc-200">{pagination.totalPages}</span> (
                {pagination.total.toLocaleString()} tracks)
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => handlePageChange(Math.max(1, page - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-[#12151a] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!pagination.hasNextPage}
                  onClick={() => handlePageChange(page + 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-[#12151a] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
