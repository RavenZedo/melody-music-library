import { ListMusic, Music, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { usePlayer } from '../hooks/usePlayer'
import { formatDuration } from '../utilities/formatTime'
import { resolveMediaUrl } from '../utilities/mediaUrl'
import { getTrackKey } from '../utilities/trackKey'

export default function QueueDrawer() {
  const {
    queue,
    currentIndex,
    isQueueOpen,
    setIsQueueOpen,
    playQueue,
    removeFromQueue,
    clearQueue,
  } = usePlayer()
  const [failedCovers, setFailedCovers] = useState({})

  if (!isQueueOpen) return null

  return (
    <aside
      aria-label="Playback queue"
      className="fixed top-0 right-0 bottom-24 z-40 flex w-full max-w-sm flex-col border-l border-zinc-800 bg-[#101318] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
        <div className="flex items-center gap-2">
          <ListMusic className="h-5 w-5 text-emerald-400" />
          <h2 className="text-sm font-semibold text-zinc-100">
            Playback Queue ({queue.length})
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {queue.length > 1 && (
            <button
              type="button"
              onClick={clearQueue}
              className="rounded-md px-2 py-1 text-xs font-medium text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200"
            >
              Clear upcoming
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsQueueOpen(false)}
            aria-label="Close queue"
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {queue.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center text-zinc-500">
            <Music className="mb-2 h-8 w-8 text-zinc-600" />
            <p className="text-sm font-medium text-zinc-400">Your queue is empty</p>
            <p className="mt-1 text-xs">Play or queue tracks to manage them here.</p>
          </div>
        ) : (
          <ul className="space-y-1.5">
            {queue.map((song, idx) => {
              const isActive = idx === currentIndex
              const trackKey = getTrackKey(song)
              const coverSrc = resolveMediaUrl(song.coverImage)
              const showCover = Boolean(coverSrc) && !failedCovers[trackKey]

              return (
                <li
                  key={`${trackKey}-${idx}`}
                  className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 transition ${
                    isActive
                      ? 'border border-emerald-500/40 bg-emerald-500/10'
                      : 'hover:bg-zinc-800/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => playQueue(queue, idx)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-800">
                      {showCover ? (
                        <img
                          src={coverSrc}
                          alt=""
                          className="h-full w-full object-cover"
                          onError={() =>
                            setFailedCovers((prev) => ({ ...prev, [trackKey]: true }))
                          }
                        />
                      ) : (
                        <Music className="h-4 w-4 text-zinc-500" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-sm font-medium ${
                          isActive ? 'text-emerald-400' : 'text-zinc-100'
                        }`}
                      >
                        {song.title}
                      </p>
                      <p className="truncate text-xs text-zinc-400">{song.artist}</p>
                    </div>
                  </button>

                  <span className="text-xs tabular-nums text-zinc-500">
                    {formatDuration(song.duration)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeFromQueue(idx)}
                    aria-label={`Remove ${song.title} from queue`}
                    className="rounded-md p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </aside>
  )
}
