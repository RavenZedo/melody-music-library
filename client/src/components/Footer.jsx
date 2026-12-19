export default function Footer() {
  return (
    <footer className="mt-12 border-t border-zinc-800/70 px-4 py-6 text-xs text-zinc-500 sm:px-8">
      <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
        <p className="font-medium text-zinc-400">
          Melody — Music Library &amp; Playlist Manager
        </p>
        <p>Demo audio catalog generated locally for playback verification.</p>
      </div>
    </footer>
  )
}
