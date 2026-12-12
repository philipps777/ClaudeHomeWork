import type { Show } from '../api/tvmaze'

/** How many shows the Hero showcase rotates through. */
export const FEATURED_COUNT = 5

/**
 * Picks the best-rated shows that have a poster, from shows that are already loaded.
 * Makes no requests. Shows without a rating come last; equal ratings keep the catalog order.
 */
export function pickFeatured(shows: Show[], count = FEATURED_COUNT): Show[] {
  return shows
    .filter((show) => show.posterUrl !== null)
    .map((show, index) => ({ show, index }))
    .sort((a, b) => (b.show.rating ?? -1) - (a.show.rating ?? -1) || a.index - b.index)
    .slice(0, count)
    .map(({ show }) => show)
}
