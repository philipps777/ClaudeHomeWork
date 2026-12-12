import { useState } from 'react'
import type { Show } from '../api/tvmaze'
import { StarIcon } from './icons'
import { PosterPlaceholder } from './PosterPlaceholder'

const MAX_GENRES = 3

interface ShowCardProps {
  show: Show
  /** Opens the details of this show. */
  onSelect: (show: Show) => void
}

export function ShowCard({ show, onSelect }: ShowCardProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const hasPoster = show.posterUrl !== null && !imageFailed
  const shownGenres = show.genres.slice(0, MAX_GENRES)
  const hiddenGenres = show.genres.length - shownGenres.length

  return (
    <article className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl bg-white/85 shadow-sm ring-1 ring-slate-200/80 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-sky-900/10 dark:bg-slate-900/85 dark:ring-slate-700/70 dark:hover:shadow-black/40 has-focus-visible:ring-2 has-focus-visible:ring-teal-500">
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
          <PosterPlaceholder name={show.name} />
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
        <h3 className="text-sm leading-snug font-semibold text-slate-900 dark:text-slate-100" title={show.name}>
          {/* The ::after layer stretches the button over the whole card, so a click anywhere opens the details.
              The clamp is on the inner span: Chrome makes a direct child of a line-clamp box inline-block,
              and an inline-block is one line for the clamp, so a long title would not be cut. */}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => onSelect(show)}
            className="block w-full text-left after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none"
          >
            <span className="line-clamp-2">{show.name}</span>
          </button>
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
