import { ListMusic, Pencil, Play, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePlayer } from '../hooks/usePlayer'
import { resolveMediaUrl } from '../utilities/mediaUrl'

export default function PlaylistCard({ playlist, onEdit, onDelete }) {
  const { playQueue } = usePlayer()
  const [failedSrcs, setFailedSrcs] = useState({})
  const songs = playlist.songs || []
  const covers = songs
    .slice(0, 4)
    .map((song) => resolveMediaUrl(song?.coverImage))
    .filter((src) => Boolean(src) && !failedSrcs[src])

  const markFailed = (src) => {
    setFailedSrcs((prev) => ({ ...prev, [src]: true }))
  }

  return (
    <article className="group flex flex-col rounded-2xl border border-zinc-800/80 bg-[#12151a] p-4 transition hover:border-zinc-700 hover:bg-[#171b22]">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-zinc-900">
        {covers.length >= 4 ? (
          <div className="grid h-full w-full grid-cols-2 grid-rows-2">
            {covers.map((src, index) => (
              <img
                key={`${src}-${index}`}
                src={src}
                alt=""
                onError={() => markFailed(src)}
                className="h-full w-full object-cover"
              />
            ))}
          </div>
        ) : covers.length > 0 ? (
          <img
            src={covers[0]}
            alt={`${playlist.name} cover`}
            onError={() => markFailed(covers[0])}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-900 text-zinc-600">
            <ListMusic className="h-10 w-10 text-emerald-500/60" />
            <span className="text-xs font-medium text-zinc-500">
              {songs.length > 0 ? `${songs.length} tracks` : 'Empty Playlist'}
            </span>
          </div>
        )}

        {songs.length > 0 && (
          <button
            type="button"
            onClick={() => playQueue(songs, 0)}
            aria-label={`Play ${playlist.name}`}
            className="absolute right-3 bottom-3 flex h-11 w-11 translate-y-1 items-center justify-center rounded-full bg-emerald-500 text-zinc-950 opacity-0 shadow-lg transition hover:scale-105 hover:bg-emerald-400 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100"
          >
            <Play className="ml-0.5 h-5 w-5 fill-zinc-950" />
          </button>
        )}
      </div>

      <div className="mt-3.5 flex-1">
        <Link
          to={`/playlists/${playlist._id}`}
          className="block truncate text-base font-semibold text-zinc-100 transition hover:text-emerald-400"
        >
          {playlist.name}
        </Link>
        <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
          {playlist.description || 'Custom playlist'}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-zinc-800/70 pt-3 text-xs text-zinc-500">
        <span>
          {songs.length} {songs.length === 1 ? 'track' : 'tracks'}
        </span>

        <div className="flex items-center gap-1">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(playlist)}
              aria-label={`Edit ${playlist.name}`}
              className="rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(playlist)}
              aria-label={`Delete ${playlist.name}`}
              className="rounded-md p-1.5 text-zinc-400 transition hover:bg-red-500/15 hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
