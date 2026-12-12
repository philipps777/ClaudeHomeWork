import { TvIcon } from './icons'

/** Gradient tile with a TV icon, shown when a show has no poster or it fails to load. */
export function PosterPlaceholder({ name }: { name: string }) {
  return (
    <div
      role="img"
      aria-label={`No poster for ${name}`}
      className="relative flex size-full flex-col items-center justify-center gap-3 overflow-hidden bg-linear-to-br from-teal-400 via-emerald-500 to-sky-600 text-white"
    >
      <div aria-hidden="true" className="absolute -top-10 -right-10 size-32 rounded-full bg-white/15 blur-2xl" />
      <div aria-hidden="true" className="absolute -bottom-12 -left-8 size-36 rounded-full bg-sky-900/25 blur-2xl" />
      <span className="relative flex size-16 items-center justify-center rounded-2xl bg-white/20 shadow-lg ring-1 ring-white/30 backdrop-blur-sm">
        <TvIcon className="size-8" />
      </span>
      <span aria-hidden="true" className="relative text-xs font-semibold tracking-wide text-white/90 uppercase">
        No poster
      </span>
    </div>
  )
}
