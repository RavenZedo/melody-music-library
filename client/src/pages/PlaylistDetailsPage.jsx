import {
  ArrowLeft,
  Check,
  ListMusic,
  Music,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import ConfirmModal from '../components/ConfirmModal'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import LoadingState from '../components/LoadingState'
import Modal from '../components/Modal'
import PlaylistFormModal from '../components/PlaylistFormModal'
import SearchBar from '../components/SearchBar'
import SongCard from '../components/SongCard'
import { useDebounce } from '../hooks/useDebounce'
import { usePlayer } from '../hooks/usePlayer'
import { getApiErrorMessage } from '../services/api'
import { searchMusicCatalog } from '../services/musicService'
import {
  addSongToPlaylist,
  deletePlaylist,
  fetchPlaylistById,
  removeSongFromPlaylist,
  updatePlaylist,
} from '../services/playlistService'
import { formatDuration } from '../utilities/formatTime'
import { resolveMediaUrl } from '../utilities/mediaUrl'
import { getTrackKey, getTrackKeys, isTrackPlayable } from '../utilities/trackKey'

export default function PlaylistDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { playQueue } = usePlayer()
  const { openSongDetails } = useOutletContext() || {}

  const [playlist, setPlaylist] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [editOpen, setEditOpen] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [addSongsOpen, setAddSongsOpen] = useState(false)
  const [catalogSongs, setCatalogSongs] = useState([])
  const [catalogLoading, setCatalogLoading] = useState(false)
  const [catalogQuery, setCatalogQuery] = useState('')
  const [addingSongKey, setAddingSongKey] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const debouncedCatalogQuery = useDebounce(catalogQuery, 300)

  const handleRetry = useCallback(() => {
    setLoading(true)
    setError('')
    setRefreshKey((k) => k + 1)
  }, [])

  useEffect(() => {
    let active = true
    fetchPlaylistById(id)
      .then((data) => {
        if (!active) return
        setPlaylist(data)
        setError('')
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Could not load playlist details'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id, refreshKey])

  useEffect(() => {
    if (!addSongsOpen) return undefined
    let active = true

    searchMusicCatalog({
      q: debouncedCatalogQuery.trim() || undefined,
      limit: 25,
    })
      .then((data) => {
        if (!active) return
        const playable = (data.tracks || []).filter(isTrackPlayable)
        setCatalogSongs(playable)
      })
      .catch((err) => {
        if (active) toast.error(getApiErrorMessage(err, 'Could not search catalog tracks'))
      })
      .finally(() => {
        if (active) setCatalogLoading(false)
      })

    return () => {
      active = false
    }
  }, [addSongsOpen, debouncedCatalogQuery])

  const openAddSongsModal = () => {
    setCatalogQuery('')
    setCatalogLoading(true)
    setAddSongsOpen(true)
  }

  const handleCatalogQueryChange = (value) => {
    setCatalogLoading(true)
    setCatalogQuery(value)
  }

  const handleEditSubmit = async (payload) => {
    setSavingEdit(true)
    try {
      const updated = await updatePlaylist(playlist._id, payload)
      setPlaylist(updated)
      setEditOpen(false)
      toast.success('Playlist updated')
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update playlist'))
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDeleteConfirm = async () => {
    setDeleting(true)
    try {
      await deletePlaylist(playlist._id)
      toast.success(`Deleted "${playlist.name}"`)
      navigate('/playlists', { replace: true })
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete playlist'))
      setDeleting(false)
    }
  }

  const handleAddSong = async (song) => {
    const key = getTrackKey(song)
    setAddingSongKey(key)
    try {
      const updated = await addSongToPlaylist(playlist._id, song)
      setPlaylist(updated)
      toast.success(`Added "${song.title}"`)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not add song'))
    } finally {
      setAddingSongKey(null)
    }
  }

  const handleRemoveSong = async (song) => {
    try {
      const updated = await removeSongFromPlaylist(playlist._id, song._id)
      setPlaylist(updated)
      toast.success(`Removed "${song.title}" from playlist`)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not remove song'))
    }
  }

  if (loading) {
    return <LoadingState message="Loading playlist..." />
  }

  if (error || !playlist) {
    return (
      <div className="space-y-4">
        <Link
          to="/playlists"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to playlists
        </Link>
        <ErrorState
          title="Playlist unavailable"
          message={error || 'This playlist could not be found.'}
          onRetry={handleRetry}
        />
      </div>
    )
  }

  const songs = playlist.songs || []
  const totalSeconds = songs.reduce((sum, item) => sum + (item.duration || 0), 0)
  const playlistTrackKeys = new Set(songs.flatMap((item) => getTrackKeys(item)))

  return (
    <div className="space-y-6">
      <Link
        to="/playlists"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition hover:text-zinc-100"
      >
        <ArrowLeft className="h-4 w-4" />
        All playlists
      </Link>

      {/* Playlist Header */}
      <section className="flex flex-col gap-6 rounded-2xl border border-zinc-800/80 bg-[#12151a] p-6 md:flex-row md:items-end">
        <div className="h-36 w-36 shrink-0 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
          {songs.length > 0 && songs[0].coverImage ? (
            <img
              src={resolveMediaUrl(songs[0].coverImage)}
              alt={`${playlist.name} cover`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-emerald-500/50">
              <ListMusic className="h-12 w-12" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
            Playlist
          </p>
          <h1 className="mt-1 truncate text-2xl font-bold text-zinc-100 sm:text-3xl">
            {playlist.name}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            {playlist.description || 'No description added yet.'}
          </p>
          <p className="mt-3 text-xs text-zinc-500">
            {songs.length} {songs.length === 1 ? 'track' : 'tracks'} &bull;{' '}
            {formatDuration(totalSeconds)} total
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {songs.length > 0 && (
            <button
              type="button"
              onClick={() => playQueue(songs, 0)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-zinc-950" />
              Play All
            </button>
          )}
          <button
            type="button"
            onClick={openAddSongsModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-semibold text-emerald-400 transition hover:bg-emerald-500/20"
          >
            <Plus className="h-4 w-4" />
            Add Songs
          </button>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            aria-label="Edit playlist"
            className="rounded-xl border border-zinc-700 bg-zinc-800/60 p-2.5 text-zinc-200 transition hover:bg-zinc-800"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            aria-label="Delete playlist"
            className="rounded-xl border border-zinc-700 bg-zinc-800/60 p-2.5 text-zinc-200 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Tracklist */}
      {songs.length === 0 ? (
        <EmptyState
          icon={ListMusic}
          title="This playlist is empty"
          description="Search Jamendo or your local catalog to add playable tracks."
          actionLabel="Add songs"
          onAction={openAddSongsModal}
        />
      ) : (
        <div className="space-y-2">
          {songs.map((song, idx) => (
            <SongCard
              key={song._id}
              song={song}
              trackList={songs}
              variant="row"
              index={idx}
              onInspect={openSongDetails}
              onRemoveFromPlaylist={handleRemoveSong}
            />
          ))}
        </div>
      )}

      {/* Add Songs Modal */}
      <Modal
        isOpen={addSongsOpen}
        onClose={() => setAddSongsOpen(false)}
        title={`Add songs to "${playlist.name}"`}
        subtitle="Search playable tracks across Jamendo and your local catalog"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <SearchBar
            value={catalogQuery}
            onChange={handleCatalogQueryChange}
            placeholder="Search by song title, artist, album, or genre..."
          />

          {catalogLoading ? (
            <LoadingState message="Searching playable tracks..." />
          ) : catalogSongs.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-400">
              No playable tracks matched your search.
            </p>
          ) : (
            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {catalogSongs.map((song) => {
                const key = getTrackKey(song)
                const isAdded = getTrackKeys(song).some((k) => playlistTrackKeys.has(k))
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800/80 bg-[#0e1116] px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-900">
                        {song.coverImage ? (
                          <img
                            src={resolveMediaUrl(song.coverImage)}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Music className="h-4 w-4 text-zinc-500" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-100">
                          {song.title}
                        </p>
                        <p className="truncate text-xs text-zinc-400">
                          {song.artist} &bull; {song.genre} &bull;{' '}
                          {song.providerName || (song.provider === 'jamendo' ? 'Jamendo' : 'Local')}
                        </p>
                      </div>
                    </div>

                    {isAdded ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-400">
                        <Check className="h-3.5 w-3.5" />
                        In playlist
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={addingSongKey === key}
                        onClick={() => handleAddSong(song)}
                        className="shrink-0 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
                      >
                        {addingSongKey === key ? 'Adding...' : 'Add'}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Modal>

      <PlaylistFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEditSubmit}
        initialData={playlist}
        submitting={savingEdit}
      />

      <ConfirmModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete playlist"
        message={`Are you sure you want to delete "${playlist.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        loading={deleting}
      />
    </div>
  )
}
