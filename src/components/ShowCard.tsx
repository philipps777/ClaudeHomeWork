import { useState } from 'react'
import type { Show } from '../api/tvmaze'
import { StarIcon, TvIcon } from './icons'

const MAX_GENRES = 3

export function ShowCard({ show }: { show: Show }) {
  const [imageFailed, setImageFailed] = useState(false)
  const hasPoster = show.posterUrl !== null && !imageFailed
  const shownGenres = show.genres.slice(0, MAX_GENRES)
  const hiddenGenres = show.genres.length - shownGenres.length

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white/85 shadow-sm ring-1 ring-slate-200/80 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-sky-900/10 dark:bg-slate-900/85 dark:ring-slate-700/70 dark:hover:shadow-black/40">
      <div className="relative aspect-2/3 overflow-hidden bg-slate-100 dark:bg-slate-800">
        {hasPoster ? (
          <img
            src={show.posterUrl ?? undefined}
            alt={`${show.name} poster`}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            role="img"
            aria-label={`No poster for ${show.name}`}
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
        )}

        <span
          className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-slate-900 shadow-sm ring-1 ring-slate-200/60 backdrop-blur-sm dark:bg-slate-900/85 dark:text-slate-100 dark:ring-slate-700/60"
          aria-label={show.rating === null ? 'No rating' : `Rating ${show.rating.toFixed(1)}`}
        >
          <StarIcon className="size-3.5 text-teal-500" />
          {show.rating === null ? 'N/A' : show.rating.toFixed(1)}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3 className="line-clamp-2 text-sm leading-snug font-semibold text-slate-900 dark:text-slate-100" title={show.name}>
          {show.name}
        </h3>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{show.year ?? 'TBA'}</p>
        {shownGenres.length > 0 && (
          <ul className="mt-auto flex flex-wrap gap-1" aria-label="Genres">
            {shownGenres.map((genre) => (
              <li key={genre} className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800 ring-1 ring-teal-100 dark:bg-teal-950/70 dark:text-teal-200 dark:ring-teal-800/60">
                {genre}
              </li>
            ))}
            {hiddenGenres > 0 && (
              <li
                className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                title={show.genres.slice(MAX_GENRES).join(', ')}
              >
                +{hiddenGenres}
              </li>
            )}
          </ul>
        )}
      </div>
    </article>
  )
}
