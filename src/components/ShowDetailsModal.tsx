import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Show } from '../api/tvmaze'
import { CloseIcon, StarIcon } from './icons'
import { PosterPlaceholder } from './PosterPlaceholder'
import { detailRows } from './showDetails'

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

interface ShowDetailsModalProps {
  show: Show
  onClose: () => void
}

export function ShowDetailsModal({ show, onClose }: ShowDetailsModalProps) {
  const titleId = useId()
  const panel = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const pressedBackdrop = useRef(false)
  const [imageFailed, setImageFailed] = useState(false)
  const hasPoster = show.posterUrl !== null && !imageFailed
  const rows = detailRows(show)

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }
    if (event.key !== 'Tab' || panel.current === null) return

    // Keep Tab and Shift+Tab inside the dialog.
    const focusable = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE))
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement
    if (event.shiftKey && (active === first || !panel.current.contains(active))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (active === last || !panel.current.contains(active))) {
      event.preventDefault()
      first.focus()
    }
  })

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => onKeyDown(event)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      // Back to the card that opened the dialog, if it is still on the page.
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  return createPortal(
    <div
      data-testid="show-details-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      // Close only when the press also started on the backdrop: a text selection dragged
      // out of the dialog ends with a click on the backdrop, and must not close it.
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressedBackdrop.current) onClose()
        pressedBackdrop.current = false
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative max-h-[90svh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl shadow-sky-950/20 ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-black/50 dark:ring-slate-700/70"
      >
        <button
          ref={closeButton}
          type="button"
          aria-label="Close details"
          onClick={onClose}
          className="absolute top-3 right-3 z-10 flex size-9 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow-sm ring-1 ring-slate-200/70 backdrop-blur-sm transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-teal-600 dark:bg-slate-800/90 dark:text-slate-300 dark:ring-slate-700/70 dark:hover:bg-slate-700 dark:hover:text-slate-100"
        >
          <CloseIcon className="size-4" />
        </button>

        <div className="grid gap-6 p-5 sm:grid-cols-[13rem_1fr] sm:p-6">
          <div className="mx-auto aspect-2/3 w-40 overflow-hidden rounded-xl bg-slate-100 shadow-md ring-1 ring-slate-200/60 sm:w-full dark:bg-slate-800 dark:ring-slate-700/60">
            {hasPoster ? (
              <img
                src={show.posterUrl ?? undefined}
                alt={`${show.name} poster`}
                onError={() => setImageFailed(true)}
                className="size-full object-cover"
              />
            ) : (
              <PosterPlaceholder name={show.name} />
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <div className="pr-10">
              <h2 id={titleId} className="text-2xl leading-tight font-bold text-slate-900 dark:text-slate-100">
                {show.name}
              </h2>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400">
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-900 ring-1 ring-slate-200/60 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700/60"
                  aria-label={show.rating === null ? 'No rating' : `Rating ${show.rating.toFixed(1)}`}
                >
                  <StarIcon className="size-3.5 text-teal-500" />
                  {show.rating === null ? 'N/A' : show.rating.toFixed(1)}
                </span>
                <span aria-label="Premiere year">{show.year ?? 'TBA'}</span>
              </p>
            </div>

            {show.genres.length > 0 && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Genres">
                {show.genres.map((genre) => (
                  <li
                    key={genre}
                    className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800 ring-1 ring-teal-100 dark:bg-teal-950/70 dark:text-teal-200 dark:ring-teal-800/60"
                  >
                    {genre}
                  </li>
                ))}
              </ul>
            )}

            {rows.length > 0 && (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                {rows.map((row) => (
                  <div key={row.label} className="contents">
                    <dt className="font-medium text-slate-500 dark:text-slate-400">{row.label}</dt>
                    <dd className="min-w-0 text-slate-900 dark:text-slate-100">
                      {row.href === undefined ? (
                        row.value
                      ) : (
                        <a
                          href={row.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="break-all text-teal-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-teal-600 dark:text-teal-300"
                        >
                          {row.value}
                        </a>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            <p className="text-sm leading-relaxed whitespace-pre-line text-slate-700 dark:text-slate-300">
              {show.summary ?? 'No description available.'}
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
