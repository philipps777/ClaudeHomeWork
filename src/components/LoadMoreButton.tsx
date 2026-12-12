import { SpinnerIcon } from './icons'

interface LoadMoreButtonProps {
  isLoading: boolean
  onClick: () => void
}

export function LoadMoreButton({ isLoading, onClick }: LoadMoreButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isLoading}
      className="inline-flex min-w-40 items-center justify-center gap-2 rounded-full bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-teal-700/20 transition hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-wait disabled:opacity-70 dark:shadow-black/30 dark:focus-visible:outline-teal-400"
    >
      {isLoading && <SpinnerIcon className="size-4" />}
      {isLoading ? 'Loading…' : 'Show more'}
    </button>
  )
}
