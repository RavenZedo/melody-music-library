import { LogOut, Menu, User } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import SearchBar from './SearchBar'

export default function Navbar({ onOpenSidebar }) {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const [quickQuery, setQuickQuery] = useState('')

  const handleQuickSearch = (query) => {
    const trimmed = query.trim()
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#0b0d10]/90 px-4 py-3 backdrop-blur-md sm:px-8">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open navigation menu"
            className="rounded-xl border border-zinc-800 bg-[#14171d] p-2 text-zinc-300 transition hover:bg-zinc-800 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <SearchBar
            value={quickQuery}
            onChange={setQuickQuery}
            onSubmit={handleQuickSearch}
            placeholder="Quick search tracks, artists, genres..."
            className="w-full max-w-md"
          />
        </div>

        <div className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <>
              <div className="hidden items-center gap-2.5 rounded-xl border border-zinc-800 bg-[#12151a] px-3 py-1.5 sm:flex">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">
                  {user?.name?.charAt(0)?.toUpperCase() || <User className="h-3.5 w-3.5" />}
                </span>
                <div className="max-w-36">
                  <p className="truncate text-xs font-semibold text-zinc-100">{user?.name}</p>
                  <p className="truncate text-[10px] text-zinc-500">{user?.email}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-[#14171d] px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl border border-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-800"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
