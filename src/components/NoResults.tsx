import { SearchIcon } from './icons'

interface NoResultsProps {
  query: string
}

export function NoResults({ query }: NoResultsProps) {
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-3 rounded-2xl bg-white/70 px-6 py-12 text-center ring-1 ring-slate-200/70 dark:bg-slate-900/70 dark:ring-slate-700/60"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-600 dark:bg-teal-950 dark:text-teal-300">
        <SearchIcon className="size-6" />
      </span>
      <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">No shows found for “{query}”.</p>
      <p className="text-sm text-slate-600 dark:text-slate-400">Check the spelling or try another name.</p>
    </div>
  )
}
