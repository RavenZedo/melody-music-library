import { Disc3 } from 'lucide-react'

export default function LoadingState({ message = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-zinc-400 ${
        fullScreen ? 'min-h-screen bg-[#0b0d10]' : 'py-16'
      }`}
      role="status"
      aria-live="polite"
    >
      <Disc3 className="h-8 w-8 animate-spin text-emerald-400" />
      <p className="text-sm font-medium text-zinc-400">{message}</p>
    </div>
  )
}
