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

/** Loads one page of the TVmaze show index (`/shows?page=N`, up to 250 shows). */
export async function fetchShowsPage(
  page: number,
  signal?: AbortSignal,
): Promise<ShowsPage> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/shows?page=${page}`, { signal })
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new ApiError('Network error')
  }

  if (response.status === 404) return { shows: [], isLastPage: true }
  if (!response.ok) throw new ApiError(`HTTP ${response.status}`)

  let data: unknown
  try {
    data = await response.json()
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new ApiError('Invalid response')
  }
  if (!Array.isArray(data)) throw new ApiError('Invalid response')

  return { shows: (data as TvmazeShow[]).map(toShow), isLastPage: false }
}
