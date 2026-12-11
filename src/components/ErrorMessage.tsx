import { SpinnerIcon } from './icons'

interface ErrorMessageProps {
  reason: string
  isRetrying: boolean
  onRetry: () => void
}

export function ErrorMessage({ reason, isRetrying, onRetry }: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-rose-900 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p className="font-semibold">Could not load shows</p>
        <p className="text-sm text-rose-800/80">Reason: {reason}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-rose-900 shadow-sm ring-1 ring-rose-200 transition hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-wait disabled:opacity-70"
      >
        {isRetrying && <SpinnerIcon className="size-4" />}
        Try again
      </button>
    </div>
  )
}
