import {
  Compass,
  Heart,
  Home,
  ListMusic,
  Plus,
  Search,
  X,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import logoUrl from '../assets/melody-logo.svg'
import { useAuth } from '../hooks/useAuth'

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, requiresAuth: true },
  { to: '/explore', label: 'Explore', icon: Compass, requiresAuth: false },
  { to: '/search', label: 'Search', icon: Search, requiresAuth: false },
  { to: '/liked', label: 'Liked Songs', icon: Heart, requiresAuth: true },
  { to: '/playlists', label: 'Playlists', icon: ListMusic, requiresAuth: true },
]

export default function Sidebar({ isOpen, onClose, onCreatePlaylist }) {
  const { isAuthenticated } = useAuth()

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.requiresAuth || isAuthenticated,
  )

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-zinc-800/80 bg-[#0e1116] pb-24 transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0 lg:pb-24 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-zinc-800/70 px-5 py-4">
          <NavLink
            to={isAuthenticated ? '/' : '/explore'}
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <img src={logoUrl} alt="Melody logo" className="h-9 w-9 rounded-xl" />
            <div>
              <span className="block text-base font-bold tracking-tight text-zinc-100">
                Melody
              </span>
              <span className="block text-[11px] font-medium text-emerald-400">
                Music Library
              </span>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {visibleItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        {isAuthenticated && onCreatePlaylist && (
          <div className="border-t border-zinc-800/70 p-4">
            <button
              type="button"
              onClick={() => {
                onClose()
                onCreatePlaylist()
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-semibold text-emerald-400 transition hover:bg-emerald-500/20"
            >
              <Plus className="h-4 w-4" />
              New Playlist
            </button>
          </div>
        )}
      </aside>
    </>
  )
}
