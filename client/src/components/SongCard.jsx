import {
  Ban,
  ExternalLink,
  Heart,
  Info,
  ListMusic,
  ListPlus,
  Music,
  Pause,
  Play,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { usePlayer } from '../hooks/usePlayer'
import { formatDuration } from '../utilities/formatTime'
import { resolveMediaUrl } from '../utilities/mediaUrl'
import { getTrackKey, isTrackPlayable } from '../utilities/trackKey'

function getProviderLabel(song) {
  if (song?.providerName) return song.providerName
  if (song?.provider === 'jamendo') return 'Jamendo'
  if (song?.provider === 'musicbrainz') return 'MusicBrainz'
  return 'Local'
}

export default function SongCard({
  song,
  trackList = null,
  variant = 'grid',
  index = null,
  onAddToPlaylist,
  onInspect,
  onRemoveFromPlaylist,
}) {
  const { currentSong, isPlaying, playSong, addToQueue } = usePlayer()
  const { isSongLiked, toggleLikeSong } = useAuth()
  const [imgError, setImgError] = useState(false)

  const playable = isTrackPlayable(song)
  const trackKey = getTrackKey(song)
  const isCurrent = currentSong && getTrackKey(currentSong) === trackKey
  const isActivelyPlaying = isCurrent && isPlaying
  const liked = playable && isSongLiked(song)
  const coverSrc = resolveMediaUrl(song.coverImage)
  const providerLabel = getProviderLabel(song)

  const handlePlayToggle = () => {
    if (!playable) return
    playSong(song, trackList)
  }

  if (variant === 'row') {
    return (
      <div
        className={`group flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition ${
          isCurrent
            ? 'border-emerald-500/40 bg-emerald-500/10'
            : 'border-transparent bg-[#12151a] hover:border-zinc-800 hover:bg-[#171b22]'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {index !== null && (
            <span className="hidden w-6 text-center text-xs font-medium text-zinc-500 sm:inline-block">
              {isActivelyPlaying ? (
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              ) : (
                index + 1
              )}
            </span>
          )}

          {playable ? (
            <button
              type="button"
              onClick={handlePlayToggle}
              aria-label={isActivelyPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
              className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-zinc-800"
            >
              {coverSrc && !imgError ? (
                <img
                  src={coverSrc}
                  alt={`${song.title} artwork`}
                  className="h-full w-full object-cover"
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-zinc-500">
                  <Music className="h-5 w-5" />
                </div>
              )}
              <span
                className={`absolute inset-0 flex items-center justify-center bg-black/55 transition ${
                  isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
              >
                {isActivelyPlaying ? (
                  <Pause className="h-4 w-4 fill-emerald-400 text-emerald-400" />
                ) : (
                  <Play className="h-4 w-4 fill-white text-white" />
                )}
              </span>
            </button>
          ) : (
            <div
              title="Playback unavailable"
              className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-500"
            >
              {coverSrc && !imgError ? (
                <img
                  src={coverSrc}
                  alt={`${song.title} artwork`}
                  className="h-full w-full object-cover opacity-55"
                  onError={() => setImgError(true)}
                />
              ) : (
                <Music className="h-5 w-5" />
              )}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onInspect ? onInspect(song) : playable ? handlePlayToggle() : undefined
                }
                className={`truncate text-left text-sm font-semibold transition hover:underline ${
                  isCurrent ? 'text-emerald-400' : 'text-zinc-100'
                }`}
              >
                {song.title}
              </button>
              <span
                className={`hidden shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold sm:inline-block ${
                  song.provider === 'jamendo'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : song.provider === 'musicbrainz'
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {providerLabel}
              </span>
            </div>
            <p className="truncate text-xs text-zinc-400">
              {song.artist}
              {song.album && (
                <>
                  <span className="mx-1.5 text-zinc-600">&bull;</span>
                  <span className="text-zinc-500">{song.album}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {!playable && (
            <span className="hidden items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300 sm:inline-flex">
              <Ban className="h-3 w-3" />
              Playback unavailable
            </span>
          )}

          {song.genre && (
            <span className="hidden rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium text-zinc-400 md:inline-block">
              {song.genre}
            </span>
          )}

          <span className="w-11 text-right text-xs tabular-nums text-zinc-500">
            {formatDuration(song.duration)}
          </span>

          {playable ? (
            <>
              <button
                type="button"
                onClick={() => toggleLikeSong(song)}
                aria-label={liked ? `Unlike ${song.title}` : `Like ${song.title}`}
                className={`rounded-lg p-1.5 transition ${
                  liked
                    ? 'text-emerald-400 hover:bg-emerald-500/15'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                }`}
              >
                <Heart className={`h-4 w-4 ${liked ? 'fill-emerald-400' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => addToQueue(song)}
                title="Add to queue"
                aria-label={`Add ${song.title} to queue`}
                className="hidden rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 sm:inline-flex"
              >
                <ListMusic className="h-4 w-4" />
              </button>

              {onAddToPlaylist && (
                <button
                  type="button"
                  onClick={() => onAddToPlaylist(song)}
                  title="Add to playlist"
                  aria-label={`Add ${song.title} to playlist`}
                  className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
                >
                  <ListPlus className="h-4 w-4" />
                </button>
              )}
            </>
          ) : (
            song.shareUrl && (
              <a
                href={song.shareUrl}
                target="_blank"
                rel="noreferrer"
                title="View metadata source"
                aria-label={`View ${song.title} on ${providerLabel}`}
                className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )
          )}

          {onInspect && (
            <button
              type="button"
              onClick={() => onInspect(song)}
              title="Track details"
              aria-label={`View details for ${song.title}`}
              className="hidden rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 sm:inline-flex"
            >
              <Info className="h-4 w-4" />
            </button>
          )}

          {onRemoveFromPlaylist && (
            <button
              type="button"
              onClick={() => onRemoveFromPlaylist(song)}
              title="Remove from playlist"
              aria-label={`Remove ${song.title} from playlist`}
              className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-red-500/15 hover:text-red-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <article
      className={`group flex flex-col rounded-2xl border p-3.5 transition ${
        isCurrent
          ? 'border-emerald-500/45 bg-[#151c19]'
          : 'border-zinc-800/80 bg-[#12151a] hover:border-zinc-700 hover:bg-[#171b22]'
      }`}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-zinc-900">
        {coverSrc && !imgError ? (
          <img
            src={coverSrc}
            alt={`${song.title} album artwork`}
            className={`h-full w-full object-cover transition duration-300 ${
              playable ? 'group-hover:scale-[1.03]' : 'opacity-65'
            }`}
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-zinc-600">
            <Music className="h-10 w-10" />
            <span className="text-[11px] font-medium text-zinc-500">No artwork</span>
          </div>
        )}

        <span
          className={`absolute top-2.5 left-2.5 rounded-md px-2 py-0.5 text-[10px] font-semibold backdrop-blur-xs ${
            song.provider === 'jamendo'
              ? 'bg-emerald-500/85 text-zinc-950'
              : song.provider === 'musicbrainz'
                ? 'bg-amber-500/85 text-zinc-950'
                : 'bg-zinc-900/85 text-zinc-200'
          }`}
        >
          {providerLabel}
        </span>

        {playable ? (
          <button
            type="button"
            onClick={handlePlayToggle}
            aria-label={isActivelyPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
            className={`absolute right-3 bottom-3 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-zinc-950 shadow-lg transition hover:scale-105 hover:bg-emerald-400 ${
              isCurrent
                ? 'translate-y-0 opacity-100'
                : 'translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100'
            }`}
          >
            {isActivelyPlaying ? (
              <Pause className="h-5 w-5 fill-zinc-950" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-zinc-950" />
            )}
          </button>
        ) : (
          <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-zinc-950/90 px-2.5 py-1 text-[10px] font-semibold text-amber-300">
            <Ban className="h-3 w-3" />
            Unavailable
          </span>
        )}
      </div>

      <div className="mt-3.5 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() =>
              onInspect ? onInspect(song) : playable ? handlePlayToggle() : undefined
            }
            className={`block w-full truncate text-left text-sm font-semibold hover:underline ${
              isCurrent ? 'text-emerald-400' : 'text-zinc-100'
            }`}
          >
            {song.title}
          </button>
          <p className="mt-0.5 truncate text-xs text-zinc-400">{song.artist}</p>
        </div>

        {playable && (
          <button
            type="button"
            onClick={() => toggleLikeSong(song)}
            aria-label={liked ? `Unlike ${song.title}` : `Like ${song.title}`}
            className={`shrink-0 rounded-lg p-1.5 transition ${
              liked
                ? 'text-emerald-400 hover:bg-emerald-500/15'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
            }`}
          >
            <Heart className={`h-4 w-4 ${liked ? 'fill-emerald-400' : ''}`} />
          </button>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-zinc-800/70 pt-2.5 text-xs text-zinc-500">
        <span className="max-w-28 truncate rounded-md bg-zinc-800/80 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
          {song.genre || 'Independent'}
        </span>

        <div className="flex items-center gap-1">
          <span className="mr-1 tabular-nums">{formatDuration(song.duration)}</span>
          {playable && (
            <>
              <button
                type="button"
                onClick={() => addToQueue(song)}
                title="Add to queue"
                aria-label={`Add ${song.title} to queue`}
                className="rounded-md p-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
              >
                <ListMusic className="h-3.5 w-3.5" />
              </button>
              {onAddToPlaylist && (
                <button
                  type="button"
                  onClick={() => onAddToPlaylist(song)}
                  title="Add to playlist"
                  aria-label={`Add ${song.title} to playlist`}
                  className="rounded-md p-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
                >
                  <ListPlus className="h-3.5 w-3.5" />
                </button>
              )}
            </>
          )}
          {onInspect && (
            <button
              type="button"
              onClick={() => onInspect(song)}
              title="Track details"
              aria-label={`View details for ${song.title}`}
              className="rounded-md p-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
