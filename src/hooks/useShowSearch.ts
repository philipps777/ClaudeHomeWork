import { useCallback, useEffect, useState } from 'react'
import { ApiError, isAbortError, searchShows, type Show } from '../api/tvmaze'

/** Wait after the last keystroke before the search request starts. */
export const SEARCH_DEBOUNCE_MS = 300

interface SearchResult {
  /** The trimmed query and the attempt this result belongs to. */
  query: string
  attempt: number
  shows: Show[] | null
  error: string | null
}

export function useShowSearch(query: string) {
  const trimmed = query.trim()
  const isActive = trimmed !== ''
  const [result, setResult] = useState<SearchResult | null>(null)
  /** Grows with every "Try again", so the same query runs again. */
  const [attempt, setAttempt] = useState(0)

  // A new query drops the stored result at once. Otherwise, when the same text is typed
  // again (for example after clearing the field), its old result or error would show as
  // final while a new request runs.
  const [resultQuery, setResultQuery] = useState(trimmed)
  if (resultQuery !== trimmed) {
    setResultQuery(trimmed)
    setResult(null)
  }

  useEffect(() => {
    if (trimmed === '') return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const shows = await searchShows(trimmed, controller.signal)
        if (controller.signal.aborted) return
        setResult({ query: trimmed, attempt, shows, error: null })
      } catch (error) {
        if (controller.signal.aborted || isAbortError(error)) return
        setResult({
          query: trimmed,
          attempt,
          shows: null,
          error: error instanceof ApiError ? error.message : 'Unexpected error',
        })
      }
    }, SEARCH_DEBOUNCE_MS)
    // A newer query, a retry, clearing the field or unmount: cancel the timer and the request.
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [trimmed, attempt])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])

  const forQuery = isActive && result?.query === trimmed ? result : null
  const isCurrent = forQuery !== null && forQuery.attempt === attempt
  return {
    isActive,
    query: trimmed,
    /** True while the debounce timer or the request for the current query runs. */
    isSearching: isActive && !isCurrent,
    results: isCurrent ? forQuery.shows : null,
    /** The last error for this query; it stays visible while "Try again" runs. */
    error: forQuery?.error ?? null,
    retry,
  }
}
