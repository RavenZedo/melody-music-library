import {
  Ban,
  Calendar,
  Clock,
  Disc,
  ExternalLink,
  Heart,
  ListMusic,
  ListPlus,
  Music,
  Pause,
  Play,
  Scale,
} from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { usePlayer } from '../hooks/usePlayer'
import { formatDuration } from '../utilities/formatTime'
import { resolveMediaUrl } from '../utilities/mediaUrl'
import { getTrackKey, isTrackPlayable } from '../utilities/trackKey'
import Modal from './Modal'

export default function SongDetailsModal({ isOpen, onClose, song, onAddToPlaylist }) {
  const { currentSong, isPlaying, playSong, addToQueue } = usePlayer()
  const { isSongLiked, toggleLikeSong } = useAuth()
  const [imgError, setImgError] = useState(false)

  if (!song) return null

  const playable = isTrackPlayable(song)
  const trackKey = getTrackKey(song)
  const isCurrent = currentSong && getTrackKey(currentSong) === trackKey
  const isActivelyPlaying = isCurrent && isPlaying
  const liked = playable && isSongLiked(song)
  const coverSrc = resolveMediaUrl(song.coverImage)
  const providerLabel =
    song.providerName ||
    (song.provider === 'jamendo'
      ? 'Jamendo'
      : song.provider === 'musicbrainz'
        ? 'MusicBrainz'
        : 'Melody Local')

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Track information" maxWidth="max-w-md">
      <div className="flex flex-col items-center text-center sm:flex-row sm:items-start sm:text-left">
        <div className="h-32 w-32 shrink-0 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
          {coverSrc && !imgError ? (
            <img
              src={coverSrc}
              alt={`${song.title} artwork`}
              className="h-full w-full object-cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-zinc-600">
              <Music className="h-10 w-10" />
            </div>
          )}
        </div>

        <div className="mt-4 min-w-0 flex-1 sm:mt-0 sm:ml-5">
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
            <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
              {song.genre || 'Independent'}
            </span>
            <span className="inline-block rounded-full border border-zinc-700 bg-zinc-800/80 px-2.5 py-0.5 text-xs font-medium text-zinc-300">
              {providerLabel}
            </span>
          </div>
          <h3 className="mt-2 text-lg font-bold text-zinc-100">{song.title}</h3>
          <p className="text-sm text-zinc-400">{song.artist}</p>

          <dl className="mt-3 space-y-1.5 text-xs text-zinc-400">
            <div className="flex items-center justify-center gap-2 sm:justify-start">
              <Disc className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
              <dt className="sr-only">Album</dt>
              <dd className="truncate">{song.album || 'Singles'}</dd>
            </div>
            <div className="flex items-center justify-center gap-2 sm:justify-start">
              <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
              <dt className="sr-only">Duration</dt>
              <dd>{formatDuration(song.duration)}</dd>
            </div>
            {song.releaseDate && (
              <div className="flex items-center justify-center gap-2 sm:justify-start">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                <dt className="sr-only">Release Date</dt>
                <dd>{song.releaseDate}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {!playable && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          <Ban className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>
            {song.unavailableReason ||
              'Playback is unavailable for this track. Only metadata is provided.'}
          </p>
        </div>
      )}

      {(song.licenseUrl || song.shareUrl) && (
        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
          {song.licenseUrl && (
            <a
              href={song.licenseUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-emerald-400 hover:underline"
            >
              <Scale className="h-3.5 w-3.5" />
              License terms
            </a>
          )}
          {song.shareUrl && (
            <a
              href={song.shareUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-white hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View on {providerLabel}
            </a>
          )}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-zinc-800 pt-4">
        {playable ? (
          <>
            <button
              type="button"
              onClick={() => playSong(song)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              {isActivelyPlaying ? (
                <>
                  <Pause className="h-4 w-4 fill-zinc-950" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-zinc-950" />
                  Play track
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleLikeSong(song)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
                liked
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                  : 'border-zinc-700 bg-zinc-800/60 text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              <Heart className={`h-4 w-4 ${liked ? 'fill-emerald-400' : ''}`} />
              {liked ? 'Liked' : 'Like'}
            </button>

            <button
              type="button"
              onClick={() => addToQueue(song)}
              title="Add to queue"
              className="rounded-xl border border-zinc-700 bg-zinc-800/60 p-2.5 text-zinc-200 transition hover:bg-zinc-800"
            >
              <ListMusic className="h-4 w-4" />
            </button>

            {onAddToPlaylist && (
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onAddToPlaylist(song)
                }}
                title="Add to playlist"
                className="rounded-xl border border-zinc-700 bg-zinc-800/60 p-2.5 text-zinc-200 transition hover:bg-zinc-800"
              >
                <ListPlus className="h-4 w-4" />
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-800/60 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800"
          >
            Close
          </button>
        )}
      </div>
    </Modal>
  )
}
