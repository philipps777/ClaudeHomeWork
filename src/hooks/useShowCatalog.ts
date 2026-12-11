import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ApiError, fetchShowsPage, isAbortError, type Show } from '../api/tvmaze'

/** How many cards one "Show more" click reveals. */
export const BATCH_SIZE = 20

interface CatalogState {
  /** All loaded shows (the buffer), without duplicate ids. */
  shows: Show[]
  visibleCount: number
  /** The next TVmaze API page to request. Changes only after a successful request. */
  nextApiPage: number
  reachedEnd: boolean
  isLoading: boolean
  error: string | null
}

const initialState: CatalogState = {
  shows: [],
  visibleCount: 0,
  nextApiPage: 0,
  reachedEnd: false,
  isLoading: true,
  error: null,
}

/** Appends shows whose id is not in `existing` yet. Keeps the API order. */
export function mergeUnique(existing: Show[], incoming: Show[]): Show[] {
  const seen = new Set(existing.map((show) => show.id))
  const added: Show[] = []
  for (const show of incoming) {
    if (seen.has(show.id)) continue
    seen.add(show.id)
    added.push(show)
  }
  return added.length > 0 ? [...existing, ...added] : existing
}

export function useShowCatalog() {
  const [state, setState] = useState<CatalogState>(initialState)

  const latest = useRef(state)
  useLayoutEffect(() => {
    latest.current = state
  }, [state])

  /** Token of the request that is running now, or null. Guards against parallel requests. */
  const inFlight = useRef<number | null>(null)
  /** Increases with every request and on unmount; a response with an older token is ignored. */
  const generation = useRef(0)
  const controller = useRef<AbortController | null>(null)

  /** The only request path: first load, "Show more" with an empty buffer, and "Try again". */
  const loadNextPage = useCallback(async () => {
    if (inFlight.current !== null) return

    const token = ++generation.current
    inFlight.current = token
    const abortController = new AbortController()
    controller.current = abortController
    const page = latest.current.nextApiPage

    setState((prev) => ({ ...prev, isLoading: true }))
    try {
      const result = await fetchShowsPage(page, abortController.signal)
      if (token !== generation.current) return
      setState((prev) => {
        const shows = mergeUnique(prev.shows, result.shows)
        return {
          ...prev,
          shows,
          nextApiPage: result.isLastPage ? prev.nextApiPage : prev.nextApiPage + 1,
          reachedEnd: result.isLastPage,
          visibleCount: Math.min(prev.visibleCount + BATCH_SIZE, shows.length),
          isLoading: false,
          error: null,
        }
      })
    } catch (error) {
      if (token !== generation.current || isAbortError(error)) return
      // Keep shows, visibleCount and nextApiPage: "Try again" repeats the same request.
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: error instanceof ApiError ? error.message : 'Unexpected error',
      }))
    } finally {
      if (inFlight.current === token) inFlight.current = null
      if (controller.current === abortController) controller.current = null
    }
  }, [])

  /** Aborts the running request, makes its response stale, and frees the guard. */
  const cancelPending = useCallback(() => {
    controller.current?.abort()
    generation.current++
    inFlight.current = null
  }, [])

  useEffect(() => {
    void loadNextPage()
    // Under StrictMode the cleanup runs between the two effect calls: it cancels the
    // first request and frees the guard, so the second call can start its own request.
    return cancelPending
  }, [loadNextPage, cancelPending])

  const showMore = useCallback(() => {
    if (inFlight.current !== null) return
    const { shows, visibleCount, reachedEnd } = latest.current
    if (visibleCount + BATCH_SIZE <= shows.length || reachedEnd) {
      setState((prev) => ({
        ...prev,
        visibleCount: Math.min(prev.visibleCount + BATCH_SIZE, prev.shows.length),
      }))
      return
    }
    void loadNextPage()
  }, [loadNextPage])

  const retry = useCallback(() => {
    void loadNextPage()
  }, [loadNextPage])

  const { shows, visibleCount, nextApiPage, reachedEnd, isLoading, error } = state
  // Only the request for page 0 is the initial load. A later request with an empty
  // buffer (for example after an empty first page) is "loading more".
  const isInitialLoading = isLoading && nextApiPage === 0 && shows.length === 0
  return {
    visibleShows: shows.slice(0, visibleCount),
    isInitialLoading,
    isLoadingMore: isLoading && !isInitialLoading,
    isLoading,
    error,
    hasMore: !reachedEnd || visibleCount < shows.length,
    showMore,
    retry,
  }
}
