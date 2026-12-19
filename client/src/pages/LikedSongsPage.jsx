import { Heart, Play } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import LoadingState from '../components/LoadingState'
import SongCard from '../components/SongCard'
import { useAuth } from '../hooks/useAuth'
import { usePlayer } from '../hooks/usePlayer'
import { getApiErrorMessage } from '../services/api'
import { fetchLikedSongs } from '../services/userService'
import { formatDuration } from '../utilities/formatTime'

export default function LikedSongsPage() {
  const { isSongLiked } = useAuth()
  const { playQueue } = usePlayer()
  const { openAddToPlaylist, openSongDetails } = useOutletContext() || {}
  const navigate = useNavigate()

  const [songs, setSongs] = useState([])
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
    fetchLikedSongs()
      .then((data) => {
        if (!active) return
        setSongs(data.likedSongs || [])
        setError('')
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load your liked songs'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [refreshKey])

  // Keep list visually synced immediately when user unlikes a local or external song
  const visibleSongs = songs.filter((song) => isSongLiked(song))
  const totalSeconds = visibleSongs.reduce((sum, song) => sum + (song.duration || 0), 0)

  if (loading) {
    return <LoadingState message="Loading your liked songs..." />
  }

  if (error) {
    return <ErrorState title="Could not load liked songs" message={error} onRetry={handleRetry} />
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800/80 bg-[#12151a] p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <Heart className="h-8 w-8 fill-emerald-400" />
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
              Collection
            </p>
            <h1 className="text-2xl font-bold text-zinc-100 sm:text-3xl">Liked Songs</h1>
            <p className="mt-1 text-xs text-zinc-400">
              {visibleSongs.length} {visibleSongs.length === 1 ? 'track' : 'tracks'} &bull;{' '}
              {formatDuration(totalSeconds)} total
            </p>
          </div>
        </div>

        {visibleSongs.length > 0 && (
          <button
            type="button"
            onClick={() => playQueue(visibleSongs, 0)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            <Play className="h-4 w-4 fill-zinc-950" />
            Play All
          </button>
        )}
      </div>

      {visibleSongs.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No liked songs yet"
          description="Tap the heart icon on any local or Jamendo track while browsing to save your favourites here."
          actionLabel="Explore tracks"
          onAction={() => navigate('/explore')}
        />
      ) : (
        <div className="space-y-2">
          {visibleSongs.map((song, idx) => (
            <SongCard
              key={song._id || song.id}
              song={song}
              trackList={visibleSongs}
              variant="row"
              index={idx}
              onAddToPlaylist={openAddToPlaylist}
              onInspect={openSongDetails}
            />
          ))}
        </div>
      )}
    </div>
  )
}
