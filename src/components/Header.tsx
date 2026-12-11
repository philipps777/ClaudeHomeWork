import { TvIcon } from './icons'

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/70 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        <a href={import.meta.env.BASE_URL} className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600">
          <span className="flex size-9 items-center justify-center rounded-xl bg-teal-500 text-white shadow-sm shadow-teal-700/30">
            <TvIcon className="size-5" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900">PrimeSerials</span>
        </a>
      </div>
    </header>
  )
}
