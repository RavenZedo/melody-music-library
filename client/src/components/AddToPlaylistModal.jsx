import { Check, ListMusic, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { getApiErrorMessage } from '../services/api'
import {
  addSongToPlaylist,
  createPlaylist,
  fetchPlaylists,
} from '../services/playlistService'
import { getTrackKeys } from '../utilities/trackKey'
import LoadingState from './LoadingState'
import Modal from './Modal'

function playlistContainsSong(playlist, song) {
  if (!playlist || !song) return false
  const targetKeys = new Set(getTrackKeys(song))
  return (playlist.songs || []).some((item) =>
    getTrackKeys(item).some((key) => targetKeys.has(key)),
  )
}

function AddToPlaylistContent({ song, onClose }) {
  const [playlists, setPlaylists] = useState([])
  const [loading, setLoading] = useState(true)
  const [submittingId, setSubmittingId] = useState(null)
  const [quickName, setQuickName] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let active = true
    fetchPlaylists()
      .then((data) => {
        if (active) setPlaylists(data)
      })
      .catch((err) => {
        toast.error(getApiErrorMessage(err, 'Failed to load your playlists'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleSelectPlaylist = async (playlist) => {
    if (!song) return
    if (playlistContainsSong(playlist, song)) {
      toast(`"${song.title}" is already in "${playlist.name}"`)
      return
    }

    setSubmittingId(playlist._id)
    try {
      const updated = await addSongToPlaylist(playlist._id, song)
      setPlaylists((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item)),
      )
      toast.success(`Added "${song.title}" to "${playlist.name}"`)
      onClose()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not add song to playlist'))
    } finally {
      setSubmittingId(null)
    }
  }

  const handleQuickCreate = async (event) => {
    event.preventDefault()
    if (!quickName.trim() || !song) return
    setCreating(true)
    try {
      const created = await createPlaylist({ name: quickName.trim() })
      const updated = await addSongToPlaylist(created._id, song)
      setPlaylists((prev) => [updated, ...prev])
      setQuickName('')
      toast.success(`Created "${created.name}" and added "${song.title}"`)
      onClose()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not create playlist'))
    } finally {
      setCreating(false)
    }
  }

  if (loading) {
    return <LoadingState message="Loading your playlists..." />
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleQuickCreate} className="flex gap-2">
        <input
          type="text"
          value={quickName}
          onChange={(event) => setQuickName(event.target.value)}
          placeholder="New playlist name..."
          maxLength={80}
          className="flex-1 rounded-xl border border-zinc-800 bg-[#0d1014] px-3.5 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!quickName.trim() || creating}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {creating ? 'Adding...' : 'Create'}
        </button>
      </form>

      {playlists.length === 0 ? (
        <p className="rounded-xl border border-zinc-800 bg-[#0d1014] px-4 py-6 text-center text-sm text-zinc-400">
          You have no playlists yet. Create one above to save this track.
        </p>
      ) : (
        <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
          {playlists.map((playlist) => {
            const alreadyAdded = playlistContainsSong(playlist, song)
            return (
              <button
                key={playlist._id}
                type="button"
                disabled={submittingId === playlist._id}
                onClick={() => handleSelectPlaylist(playlist)}
                className="flex w-full items-center justify-between rounded-xl border border-zinc-800/80 bg-[#0e1116] px-3.5 py-2.5 text-left transition hover:border-emerald-500/40 hover:bg-zinc-800/60 disabled:opacity-50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-emerald-400">
                    <ListMusic className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-100">
                      {playlist.name}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {(playlist.songs || []).length} tracks
                    </p>
                  </div>
                </div>

                {alreadyAdded ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                    <Check className="h-3.5 w-3.5" />
                    Added
                  </span>
                ) : (
                  <span className="text-xs font-medium text-zinc-400">
                    {submittingId === playlist._id ? 'Adding...' : 'Select'}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function AddToPlaylistModal({ isOpen, onClose, song }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add to playlist"
      subtitle={song ? `${song.title} — ${song.artist}` : undefined}
    >
      {isOpen && <AddToPlaylistContent song={song} onClose={onClose} />}
    </Modal>
  )
}
