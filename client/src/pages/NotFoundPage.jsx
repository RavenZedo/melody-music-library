import { Disc3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0b0d10] px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-800 bg-[#12151a] text-emerald-400">
        <Disc3 className="h-7 w-7" />
      </div>
      <p className="text-xs font-semibold tracking-widest text-emerald-400 uppercase">404</p>
      <h1 className="mt-1 text-3xl font-bold text-zinc-100">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-zinc-400">
        The route you requested does not exist or may have been moved.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          to={isAuthenticated ? '/' : '/explore'}
          className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          {isAuthenticated ? 'Back to Home' : 'Explore Catalog'}
        </Link>
        {!isAuthenticated && (
          <Link
            to="/login"
            className="rounded-xl border border-zinc-800 bg-[#12151a] px-5 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-800"
          >
            Sign in
          </Link>
        )}
      </div>
    </div>
  )
}
