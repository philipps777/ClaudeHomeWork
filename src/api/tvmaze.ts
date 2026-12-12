export const API_BASE_URL = 'https://api.tvmaze.com'

/** Only the fields of a TVmaze show that the catalog uses. */
export interface TvmazeShow {
  id: number
  name: string
  premiered: string | null
  genres: string[] | null
  rating: { average: number | null } | null
  image: { medium: string | null; original: string | null } | null
}

export interface Show {
  id: number
  name: string
  posterUrl: string | null
  rating: number | null
  year: number | null
  genres: string[]
}

export interface ShowsPage {
  shows: Show[]
  /** True when the API answered 404: there are no shows on this or later pages. */
  isLastPage: boolean
}

export class ApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'AbortError'
  )
}

export function toShow(raw: TvmazeShow): Show {
  const premiered = raw.premiered ?? ''
  const average = raw.rating?.average

  return {
    id: raw.id,
    name: raw.name,
    posterUrl: raw.image?.medium ?? raw.image?.original ?? null,
    rating: typeof average === 'number' ? average : null,
    year: /^\d{4}/.test(premiered) ? Number(premiered.slice(0, 4)) : null,
    genres: raw.genres ?? [],
  }
}

/**
 * Fetches `url` and returns the parsed JSON array, or null for HTTP 404 when `allowNotFound`.
 * Network failures, other error statuses and bad JSON become ApiError; an abort passes through.
 */
async function fetchJsonArray(
  url: string,
  signal: AbortSignal | undefined,
  allowNotFound: boolean,
): Promise<unknown[] | null> {
  let response: Response
  try {
    response = await fetch(url, { signal })
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new ApiError('Network error')
  }

  if (allowNotFound && response.status === 404) return null
  if (!response.ok) throw new ApiError(`HTTP ${response.status}`)

  let data: unknown
  try {
    data = await response.json()
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new ApiError('Invalid response')
  }
  if (!Array.isArray(data)) throw new ApiError('Invalid response')
  return data
}

/** Loads one page of the TVmaze show index (`/shows?page=N`, up to 250 shows). */
export async function fetchShowsPage(
  page: number,
  signal?: AbortSignal,
): Promise<ShowsPage> {
  const data = await fetchJsonArray(`${API_BASE_URL}/shows?page=${page}`, signal, true)
  if (data === null) return { shows: [], isLastPage: true }
  return { shows: (data as TvmazeShow[]).map(toShow), isLastPage: false }
}

/** One item of the `/search/shows` response. */
interface TvmazeSearchResult {
  score: number
  show: TvmazeShow
}

/** Searches shows by name (`/search/shows?q=`). TVmaze returns up to 10 best matches. */
export async function searchShows(query: string, signal?: AbortSignal): Promise<Show[]> {
  const data = await fetchJsonArray(
    `${API_BASE_URL}/search/shows?q=${encodeURIComponent(query)}`,
    signal,
    false,
  )
  const seen = new Set<number>()
  const shows: Show[] = []
  for (const item of data as TvmazeSearchResult[]) {
    if (item?.show == null || seen.has(item.show.id)) continue
    seen.add(item.show.id)
    shows.push(toShow(item.show))
  }
  return shows
}
