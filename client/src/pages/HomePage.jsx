import {
  Clock,
  Compass,
  Disc3,
  Flame,
  Heart,
  ListMusic,
  Music,
  Play,
  Search,
  Sparkles,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import LoadingState from '../components/LoadingState'
import PlaylistCard from '../components/PlaylistCard'
import SongCard from '../components/SongCard'
import { useAuth } from '../hooks/useAuth'
import { usePlayer } from '../hooks/usePlayer'
import { getApiErrorMessage } from '../services/api'
import {
  fetchMusicGenres,
  fetchMusicRecommendations,
  fetchTrendingMusic,
} from '../services/musicService'
import { fetchDashboardStats } from '../services/userService'
import { formatDuration, formatPlayedAt } from '../utilities/formatTime'
import { resolveMediaUrl } from '../utilities/mediaUrl'
import { isTrackPlayable } from '../utilities/trackKey'

export default function HomePage() {
  const { user } = useAuth()
  const { playSong, playQueue } = usePlayer()
  const { openAddToPlaylist, openSongDetails } = useOutletContext() || {}

  const [dashboard, setDashboard] = useState(null)
  const [trendingTracks, setTrendingTracks] = useState([])
  const [recommendedTracks, setRecommendedTracks] = useState([])
  const [genres, setGenres] = useState([])
  const [trendingNotice, setTrendingNotice] = useState('')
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
    Promise.all([
      fetchDashboardStats(),
      fetchTrendingMusic({ limit: 12 }),
      fetchMusicRecommendations({ limit: 8 }),
      fetchMusicGenres().catch(() => []),
    ])
      .then(([dashData, trendingData, recData, genreList]) => {
        if (!active) return
        setDashboard(dashData)
        setTrendingTracks(trendingData?.tracks || [])
        setTrendingNotice(trendingData?.notice || '')
        setRecommendedTracks(recData?.tracks || [])
        setGenres(Array.isArray(genreList) ? genreList.slice(0, 10) : [])
        setError('')
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load your dashboard'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [refreshKey])

  if (loading) {
    return <LoadingState message="Loading your personal dashboard..." />
  }

  if (error) {
    return <ErrorState title="Could not load dashboard" message={error} onRetry={handleRetry} />
  }

  const stats = dashboard?.stats || {}
  const recentHistory = dashboard?.recentHistory || []
  const recentPlaylists = dashboard?.recentPlaylists || []
  const playableTrending = trendingTracks.filter(isTrackPlayable)

  const statCards = [
    {
      label: 'Liked Songs',
      value: stats.likedSongsCount ?? 0,
      icon: Heart,
      to: '/liked',
    },
    {
      label: 'Your Playlists',
      value: stats.playlistsCount ?? 0,
      icon: ListMusic,
      to: '/playlists',
    },
    {
      label: 'Tracks Played',
      value: stats.totalPlays ?? 0,
      icon: Disc3,
      to: '/explore',
    },
    {
      label: 'Top Genre',
      value: stats.topGenre || 'Explore',
      icon: Sparkles,
      to: '/explore',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-zinc-800/80 bg-[#12151a] p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
            Personal Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Search the Jamendo open music catalog, inspect MusicBrainz metadata, or play your saved library.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {playableTrending.length > 0 && (
            <button
              type="button"
              onClick={() => playQueue(playableTrending, 0)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-zinc-950" />
              Play Trending
            </button>
          )}
          <Link
            to="/search"
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-zinc-800"
          >
            <Search className="h-4 w-4 text-emerald-400" />
            Search Internet Catalog
          </Link>
        </div>
      </section>

      {/* Stats Grid */}
      <section aria-label="Listening statistics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon
          return (
            <Link
              key={card.label}
              to={card.to}
              className="group rounded-2xl border border-zinc-800/80 bg-[#12151a] p-4 transition hover:border-emerald-500/40 hover:bg-[#161a21]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-400">{card.label}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 truncate text-xl font-bold text-zinc-100 sm:text-2xl">
                {card.value}
              </p>
            </Link>
          )
        })}
      </section>

      {/* Quick Genre Links */}
      {genres.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-wider text-zinc-400 uppercase">
              Browse by Genre
            </h2>
            <Link to="/explore" className="text-xs font-semibold text-emerald-400 hover:underline">
              Explore all
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {genres.map((genreName) => (
              <Link
                key={genreName}
                to={`/explore?genre=${encodeURIComponent(genreName)}`}
                className="rounded-full border border-zinc-800 bg-[#12151a] px-3.5 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-300"
              >
                {genreName}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Trending Songs */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-emerald-400" />
              <h2 className="text-lg font-bold text-zinc-100">Trending Now</h2>
            </div>
            <p className="text-xs text-zinc-400">
              {trendingNotice || 'Popular playable tracks across Jamendo and your local catalog'}
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:underline"
          >
            <Compass className="h-3.5 w-3.5" />
            Explore catalog
          </Link>
        </div>

        {trendingTracks.length === 0 ? (
          <EmptyState
            title="No tracks found"
            description="Search for tracks on the Search page or seed local demo tracks."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {trendingTracks.map((song) => (
              <SongCard
                key={song.id || song._id}
                song={song}
                trackList={trendingTracks}
                onAddToPlaylist={openAddToPlaylist}
                onInspect={openSongDetails}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recommended / Weekly Picks */}
      {recommendedTracks.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-zinc-100">Recommended Picks</h2>
              <p className="text-xs text-zinc-400">Fresh weekly selections ready for instant streaming</p>
            </div>
            <Link to="/search" className="text-xs font-semibold text-emerald-400 hover:underline">
              Search more
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recommendedTracks.map((song) => (
              <SongCard
                key={song.id || song._id}
                song={song}
                trackList={recommendedTracks}
                onAddToPlaylist={openAddToPlaylist}
                onInspect={openSongDetails}
              />
            ))}
          </div>
        </section>
      )}

      {/* Recently Played & Playlists Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-emerald-400" />
              <h2 className="text-lg font-bold text-zinc-100">Recently Played</h2>
            </div>
          </div>

          {recentHistory.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No listening history yet"
              description="Play any local or Jamendo song and your recent playback history will appear here."
            />
          ) : (
            <div className="space-y-2 rounded-2xl border border-zinc-800/80 bg-[#12151a] p-3">
              {recentHistory.map((entry) => (
                <div
                  key={entry._id}
                  className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 transition hover:bg-zinc-800/60"
                >
                  <button
                    type="button"
                    onClick={() => playSong(entry.song)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-900">
                      {entry.song.coverImage ? (
                        <img
                          src={resolveMediaUrl(entry.song.coverImage)}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Music className="h-4 w-4 text-zinc-500" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-zinc-100">
                        {entry.song.title}
                      </p>
                      <p className="truncate text-xs text-zinc-400">{entry.song.artist}</p>
                    </div>
                  </button>

                  <div className="text-right">
                    <p className="text-xs text-zinc-400">
                      {formatPlayedAt(entry.playedAt)}
                    </p>
                    <p className="text-[11px] tabular-nums text-zinc-500">
                      {formatDuration(entry.song.duration)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ListMusic className="h-4 w-4 text-emerald-400" />
              <h2 className="text-lg font-bold text-zinc-100">Your Playlists</h2>
            </div>
            <Link
              to="/playlists"
              className="text-xs font-semibold text-emerald-400 hover:underline"
            >
              Manage playlists
            </Link>
          </div>

          {recentPlaylists.length === 0 ? (
            <EmptyState
              icon={ListMusic}
              title="No custom playlists yet"
              description="Create your first playlist to organize local and external tracks."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {recentPlaylists.map((playlist) => (
                <PlaylistCard key={playlist._id} playlist={playlist} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
