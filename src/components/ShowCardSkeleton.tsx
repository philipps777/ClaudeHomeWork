export function ShowCardSkeleton() {
  return (
    <div
      data-testid="show-skeleton"
      aria-hidden="true"
      className="flex animate-pulse flex-col overflow-hidden rounded-2xl bg-white/70 ring-1 ring-slate-200/70 dark:bg-slate-900/70 dark:ring-slate-700/60"
    >
      <div className="aspect-2/3 bg-slate-200/80 dark:bg-slate-800" />
      <div className="flex flex-col gap-2 p-3">
        <div className="h-3.5 w-4/5 rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-3 w-1/3 rounded bg-slate-200 dark:bg-slate-700" />
        <div className="flex gap-1">
          <div className="h-4 w-12 rounded-full bg-slate-200 dark:bg-slate-700" />
          <div className="h-4 w-10 rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>
      </div>
    </div>
  )
}
