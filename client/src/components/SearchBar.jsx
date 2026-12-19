import { Search, X } from 'lucide-react'

export default function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search songs, artists, or genres...',
  autoFocus = false,
  className = '',
}) {
  const handleFormSubmit = (event) => {
    event.preventDefault()
    if (onSubmit) {
      onSubmit(value)
    }
  }

  return (
    <form onSubmit={handleFormSubmit} className={`relative ${className}`}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label="Search music library"
        className="w-full rounded-xl border border-zinc-800 bg-[#14171d] py-2.5 pr-9 pl-10 text-sm text-zinc-100 placeholder-zinc-500 transition focus:border-emerald-500/70 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </form>
  )
}
