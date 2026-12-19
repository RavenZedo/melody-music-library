import {
  AlertTriangle,
  Heart,
  ListMusic,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { usePlayer } from '../hooks/usePlayer'
import { formatDuration } from '../utilities/formatTime'
import { resolveMediaUrl } from '../utilities/mediaUrl'
import { getTrackKey } from '../utilities/trackKey'

export default function MusicPlayer() {
  const {
    queue,
    currentSong,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    audioError,
    isQueueOpen,
    setIsQueueOpen,
    togglePlay,
    playNext,
    playPrevious,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeatMode,
  } = usePlayer()

  const { isSongLiked, toggleLikeSong, isAuthenticated } = useAuth()
  const [failedCoverKey, setFailedCoverKey] = useState('')

  const effectiveDuration = duration || currentSong?.duration || 0
  const progressPercent =
    effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0
  const volumePercent = isMuted ? 0 : Math.round(volume * 100)
  const liked = currentSong ? isSongLiked(currentSong) : false
  const currentKey = getTrackKey(currentSong)
  const coverSrc = resolveMediaUrl(currentSong?.coverImage)
  const showCover = Boolean(coverSrc) && failedCoverKey !== `${currentKey}:${coverSrc}`
  const providerLabel =
    currentSong?.providerName ||
    (currentSong?.provider === 'jamendo' ? 'Jamendo' : 'Local')

  return (
    <div
      role="region"
      aria-label="Music player"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-800/90 bg-[#0f1217]/95 px-3 py-2.5 backdrop-blur-md sm:px-6"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        {/* Track info */}
        <div className="flex min-w-0 items-center gap-3 sm:w-1/4">
          {currentSong ? (
            <>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900">
                {showCover ? (
                  <img
                    src={coverSrc}
                    alt={`${currentSong.title} artwork`}
                    className="h-full w-full object-cover"
                    onError={() => setFailedCoverKey(`${currentKey}:${coverSrc}`)}
                  />
                ) : (
                  <Music className="h-5 w-5 text-zinc-500" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-semibold text-zinc-100">
                    {currentSong.title}
                  </p>
                  <span className="hidden shrink-0 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400 md:inline-block">
                    {providerLabel}
                  </span>
                </div>
                <p className="truncate text-xs text-zinc-400">
                  {currentSong.artist}
                </p>
                {audioError && (
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-amber-400">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    {audioError}
                  </p>
                )}
              </div>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => toggleLikeSong(currentSong)}
                  aria-label={liked ? 'Unlike current track' : 'Like current track'}
                  className={`rounded-lg p-1.5 transition ${
                    liked
                      ? 'text-emerald-400 hover:bg-emerald-500/10'
                      : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${liked ? 'fill-emerald-400' : ''}`} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsQueueOpen(!isQueueOpen)}
                aria-label="Toggle playback queue mobile"
                className="relative rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 sm:hidden"
              >
                <ListMusic className="h-4 w-4" />
                {queue.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] font-bold text-zinc-950">
                    {queue.length}
                  </span>
                )}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3 text-zinc-500">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900">
                <Music className="h-5 w-5 text-zinc-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-300">No track playing</p>
                <p className="text-xs text-zinc-500">Pick any playable track to listen</p>
              </div>
            </div>
          )}
        </div>

        {/* Playback Controls + Seek */}
        <div className="flex flex-1 flex-col items-center gap-1.5 sm:max-w-xl">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
              title={shuffle ? 'Shuffle on' : 'Shuffle off'}
              className={`rounded-lg p-1.5 transition ${
                shuffle
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={playPrevious}
              disabled={!currentSong}
              aria-label="Previous track"
              className="rounded-lg p-1.5 text-zinc-300 transition hover:bg-zinc-800 hover:text-white disabled:opacity-40"
            >
              <SkipBack className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              disabled={!currentSong}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-zinc-950 transition hover:scale-105 hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {isBuffering ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950 border-t-transparent" />
              ) : isPlaying ? (
                <Pause className="h-4 w-4 fill-zinc-950" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-zinc-950" />
              )}
            </button>

            <button
              type="button"
              onClick={playNext}
              disabled={!currentSong}
              aria-label="Next track"
              className="rounded-lg p-1.5 text-zinc-300 transition hover:bg-zinc-800 hover:text-white disabled:opacity-40"
            >
              <SkipForward className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={cycleRepeatMode}
              aria-label={`Repeat mode: ${repeatMode}`}
              title={`Repeat: ${repeatMode}`}
              className={`rounded-lg p-1.5 transition ${
                repeatMode !== 'off'
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="h-3.5 w-3.5" />
              ) : (
                <Repeat className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <div className="flex w-full items-center gap-2.5">
            <span className="w-9 text-right text-[11px] tabular-nums text-zinc-400">
              {formatDuration(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={effectiveDuration || 100}
              step={0.5}
              value={Math.min(currentTime, effectiveDuration || 0)}
              disabled={!currentSong}
              onChange={(event) => seek(Number(event.target.value))}
              aria-label="Seek playback position"
              style={{
                background: `linear-gradient(to right, #10b981 ${progressPercent}%, #27272a ${progressPercent}%)`,
              }}
              className="melody-range h-1 w-full rounded-full"
            />
            <span className="w-9 text-[11px] tabular-nums text-zinc-400">
              {formatDuration(effectiveDuration)}
            </span>
          </div>
        </div>

        {/* Volume & Queue */}
        <div className="hidden items-center justify-end gap-3 sm:flex sm:w-1/4">
          <button
            type="button"
            onClick={() => setIsQueueOpen(!isQueueOpen)}
            aria-label="Toggle playback queue"
            className={`relative rounded-lg p-2 transition ${
              isQueueOpen
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
            }`}
          >
            <ListMusic className="h-4 w-4" />
            {queue.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-zinc-950">
                {queue.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={isMuted ? 0 : volume}
            onChange={(event) => setVolume(Number(event.target.value))}
            aria-label="Volume control"
            style={{
              background: `linear-gradient(to right, #10b981 ${volumePercent}%, #27272a ${volumePercent}%)`,
            }}
            className="melody-range h-1 w-24 rounded-full"
          />
        </div>
      </div>
    </div>
  )
}
