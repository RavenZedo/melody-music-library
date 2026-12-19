import { useCallback, useState } from 'react'
import toast from 'react-hot-toast'
import { Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { getApiErrorMessage } from '../services/api'
import { createPlaylist } from '../services/playlistService'
import AddToPlaylistModal from './AddToPlaylistModal'
import Footer from './Footer'
import MusicPlayer from './MusicPlayer'
import Navbar from './Navbar'
import PlaylistFormModal from './PlaylistFormModal'
import QueueDrawer from './QueueDrawer'
import Sidebar from './Sidebar'
import SongDetailsModal from './SongDetailsModal'

export default function AppLayout() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [playlistSongTarget, setPlaylistSongTarget] = useState(null)
  const [inspectSongTarget, setInspectSongTarget] = useState(null)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [creatingPlaylist, setCreatingPlaylist] = useState(false)

  const openAddToPlaylist = useCallback(
    (song) => {
      if (!isAuthenticated) {
        toast.error('Please sign in to add songs to playlists')
        navigate('/login')
        return
      }
      setPlaylistSongTarget(song)
    },
    [isAuthenticated, navigate],
  )

  const openSongDetails = useCallback((song) => {
    setInspectSongTarget(song)
  }, [])

  const handleSidebarCreatePlaylist = async (payload) => {
    setCreatingPlaylist(true)
    try {
      const created = await createPlaylist(payload)
      toast.success(`Created playlist "${created.name}"`)
      setCreateModalOpen(false)
      navigate(`/playlists/${created._id}`)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create playlist'))
    } finally {
      setCreatingPlaylist(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-[#0b0d10] text-zinc-100">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onCreatePlaylist={() => setCreateModalOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onOpenSidebar={() => setSidebarOpen(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8">
          <Outlet context={{ openAddToPlaylist, openSongDetails }} />
        </main>

        <div className="pb-24">
          <Footer />
        </div>
      </div>

      <QueueDrawer />
      <MusicPlayer />

      <AddToPlaylistModal
        isOpen={Boolean(playlistSongTarget)}
        onClose={() => setPlaylistSongTarget(null)}
        song={playlistSongTarget}
      />

      <SongDetailsModal
        isOpen={Boolean(inspectSongTarget)}
        onClose={() => setInspectSongTarget(null)}
        song={inspectSongTarget}
        onAddToPlaylist={openAddToPlaylist}
      />

      <PlaylistFormModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSubmit={handleSidebarCreatePlaylist}
        submitting={creatingPlaylist}
      />
    </div>
  )
}
