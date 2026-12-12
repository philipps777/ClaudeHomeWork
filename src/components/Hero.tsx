import { useEffect, useState } from 'react'
import type { Show } from '../api/tvmaze'
import { pickFeatured } from './featuredShows'
import { StarIcon } from './icons'

/** Time each featured show stays on screen. */
export const HERO_SLIDE_MS = 6000

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

interface HeroProps {
  /** Shows that are already loaded. The Hero makes no requests of its own. */
  shows: Show[]
}

export function Hero({ shows }: HeroProps) {
  const [failedIds, setFailedIds] = useState<ReadonlySet<number>>(() => new Set())
  const featured = pickFeatured(shows.filter((show) => !failedIds.has(show.id)))
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const active = featured.length > 0 ? index % featured.length : 0
  const current = featured[active] as Show | undefined
  const canRotate = featured.length > 1 && !paused

  useEffect(() => {
    if (!canRotate || prefersReducedMotion()) return
    const timer = setInterval(() => setIndex((value) => value + 1), HERO_SLIDE_MS)
    return () => clearInterval(timer)
  }, [canRotate])

  const markFailed = (id: number) => setFailedIds((prev) => new Set(prev).add(id))

  return (
    <section
      aria-label="Featured shows"
      className="relative mt-6 mb-8 overflow-hidden rounded-3xl bg-slate-950 text-white shadow-2xl shadow-teal-950/30 ring-1 ring-white/10"
      // Pause only for a mouse: a tap fires enter events, but often no leave, so a touch
      // pause could stop the slideshow for good.
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setPaused(true)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setPaused(false)
      }}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Backdrop: blurred posters that cross-fade, over a teal-emerald gradient. */}
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-br from-teal-700 via-emerald-800 to-sky-900">
        {featured.map((show, i) => (
          <img
            key={show.id}
            src={show.posterUrl ?? undefined}
            alt=""
            onError={() => markFailed(show.id)}
            className={`hero-backdrop absolute inset-0 size-full scale-125 object-cover blur-2xl transition-opacity duration-1000 ${
              i === active ? 'opacity-75' : 'opacity-0'
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-linear-to-r from-slate-950/85 via-teal-950/45 to-transparent" />
        <div className="absolute inset-0 bg-linear-to-t from-slate-950/60 via-transparent to-transparent" />
        <div className="absolute -top-24 -left-24 size-80 rounded-full bg-teal-400/35 blur-3xl" />
        <div className="absolute -right-16 -bottom-24 size-72 rounded-full bg-sky-400/25 blur-3xl" />
      </div>

      <div className="relative grid items-center gap-8 px-6 py-10 sm:px-10 sm:py-12 md:grid-cols-[1fr_auto] lg:px-14">
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-teal-200 uppercase ring-1 ring-white/15 backdrop-blur">
            <span className="size-1.5 rounded-full bg-teal-300" />
            Featured now
          </p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">Discover TV shows</h1>
          <p className="mt-3 text-base text-white/75 sm:text-lg">
            Browse thousands of series with ratings, genres and premiere years. Data by TVmaze.
          </p>

          <div className="mt-8 min-h-16">
            {current !== undefined && (
              <div key={current.id} className="hero-fade-in">
                <p className="text-xl font-semibold sm:text-2xl">{current.name}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-white/70">
                  {current.rating !== null && (
                    <span className="inline-flex items-center gap-1 font-semibold text-white">
                      <StarIcon className="size-4 text-teal-300" />
                      {current.rating.toFixed(1)}
                    </span>
                  )}
                  {current.year !== null && <span>{current.year}</span>}
                  {current.genres.length > 0 && <span>{current.genres.slice(0, 3).join(' · ')}</span>}
                </p>
              </div>
            )}
          </div>

          {featured.length > 1 && (
            <div className="mt-6 flex gap-2">
              {featured.map((show, i) => (
                <button
                  key={show.id}
                  type="button"
                  aria-label={`Feature ${show.name}`}
                  aria-current={i === active ? 'true' : undefined}
                  onClick={() => setIndex(i)}
                  className={`h-1.5 rounded-full transition-all duration-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-300 ${
                    i === active ? 'w-8 bg-white' : 'w-4 bg-white/35 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Poster stack: the active poster in front, the next one tilted behind it. */}
        {featured.length > 0 && (
          <div aria-hidden="true" className="relative hidden h-72 w-48 md:block lg:h-80 lg:w-52">
            {featured.map((show, i) => {
              const isActive = i === active
              const isNext = featured.length > 1 && i === (active + 1) % featured.length
              return (
                <img
                  key={show.id}
                  src={show.posterUrl ?? undefined}
                  alt=""
                  onError={() => markFailed(show.id)}
                  className={`absolute inset-0 size-full rounded-2xl object-cover shadow-2xl ring-1 ring-white/15 transition-all duration-1000 ease-out ${
                    isActive
                      ? 'z-10 rotate-0 opacity-100'
                      : isNext
                        ? 'translate-x-8 rotate-6 scale-90 opacity-40'
                        : 'translate-x-4 scale-95 opacity-0'
                  }`}
                />
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
