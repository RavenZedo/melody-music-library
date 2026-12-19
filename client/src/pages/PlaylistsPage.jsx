import { ListMusic, Plus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import ConfirmModal from '../components/ConfirmModal'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import LoadingState from '../components/LoadingState'
import PlaylistCard from '../components/PlaylistCard'
import PlaylistFormModal from '../components/PlaylistFormModal'
import { getApiErrorMessage } from '../services/api'
import {
  createPlaylist,
  deletePlaylist,
  fetchPlaylists,
  updatePlaylist,
} from '../services/playlistService'

export default function PlaylistsPage() {
  const [playlists, setPlaylists] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingPlaylist, setEditingPlaylist] = useState(null)
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const handleRetry = useCallback(() => {
    setLoading(true)
    setError('')
    setRefreshKey((k) => k + 1)
  }, [])

  useEffect(() => {
    let active = true
    fetchPlaylists()
      .then((data) => {
        if (!active) return
        setPlaylists(data)
        setError('')
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load your playlists'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [refreshKey])

  const openCreateModal = () => {
    setEditingPlaylist(null)
    setFormOpen(true)
  }

  const openEditModal = (playlist) => {
    setEditingPlaylist(playlist)
    setFormOpen(true)
  }

  const handleSavePlaylist = async (payload) => {
    setSaving(true)
    try {
      if (editingPlaylist) {
        const updated = await updatePlaylist(editingPlaylist._id, payload)
        setPlaylists((prev) =>
          prev.map((item) => (item._id === updated._id ? updated : item)),
        )
        toast.success(`Updated "${updated.name}"`)
      } else {
        const created = await createPlaylist(payload)
        setPlaylists((prev) => [created, ...prev])
        toast.success(`Created "${created.name}"`)
      }
      setFormOpen(false)
      setEditingPlaylist(null)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save playlist'))
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deletePlaylist(deleteTarget._id)
      setPlaylists((prev) => prev.filter((item) => item._id !== deleteTarget._id))
      toast.success(`Deleted "${deleteTarget.name}"`)
      setDeleteTarget(null)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete playlist'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
            Your Library
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
            Playlists
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Create, edit, and organize custom playlists for every listening mood.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          New Playlist
        </button>
      </div>

      {loading ? (
        <LoadingState message="Loading playlists..." />
      ) : error ? (
        <ErrorState title="Could not load playlists" message={error} onRetry={handleRetry} />
      ) : playlists.length === 0 ? (
        <EmptyState
          icon={ListMusic}
          title="No playlists created yet"
          description="Create your first custom playlist and start curating your favourite tracks."
          actionLabel="Create playlist"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {playlists.map((playlist) => (
            <PlaylistCard
              key={playlist._id}
              playlist={playlist}
              onEdit={openEditModal}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <PlaylistFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditingPlaylist(null)
        }}
        onSubmit={handleSavePlaylist}
        initialData={editingPlaylist}
        submitting={saving}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete playlist"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.name}"? Songs in the catalog will not be deleted.`
            : ''
        }
        confirmLabel="Delete playlist"
        loading={deleting}
      />
    </div>
  )
}
