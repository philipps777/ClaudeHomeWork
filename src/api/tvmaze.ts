export const API_BASE_URL = 'https://api.tvmaze.com'

/** Only the fields of a TVmaze show that the catalog uses. */
export interface TvmazeShow {
  id: number
  name: string
  premiered: string | null
  genres: string[] | null
  rating: { average: number | null } | null
  image: { medium: string | null; original: string | null } | null
  language?: string | null
  status?: string | null
  runtime?: number | null
  averageRuntime?: number | null
  schedule?: { time?: string | null; days?: string[] | null } | null
  network?: { name?: string | null } | null
  webChannel?: { name?: string | null } | null
  /** HTML, for example `<p><b>Name</b> is a show…</p>`. */
  summary?: string | null
  officialSite?: string | null
}

export interface ShowChannel {
  kind: 'network' | 'web'
  name: string
}

export interface Show {
  id: number
  name: string
  posterUrl: string | null
  rating: number | null
  year: number | null
  genres: string[]
  language: string | null
  status: string | null
  channel: ShowChannel | null
  /** Episode length in minutes. */
  runtime: number | null
  schedule: { days: string[]; time: string | null }
  /** Plain text without HTML; paragraphs are separated by a blank line. */
  summary: string | null
  /** Only an http(s) URL. */
  officialSite: string | null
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

/** A trimmed non-empty string, or null for anything else. */
export function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

function positiveNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

/**
 * Turns the TVmaze HTML summary into plain text. DOMParser makes an inert document:
 * scripts do not run and images do not load. Entities like `&amp;` are decoded.
 */
export function stripHtml(html: unknown): string | null {
  const source = cleanText(html)
  if (source === null) return null
  // Raw line breaks inside the HTML are only whitespace. Only <br> and closing block tags start a paragraph.
  const withBreaks = source
    .replace(/\s+/g, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])\s*>/gi, '\n')
  const text = new DOMParser().parseFromString(withBreaks, 'text/html').body.textContent ?? ''
  const paragraphs = text
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line !== '')
  return paragraphs.length > 0 ? paragraphs.join('\n\n') : null
}

function httpUrl(value: unknown): string | null {
  const text = cleanText(value)
  if (text === null) return null
  try {
    const url = new URL(text)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

function toChannel(raw: TvmazeShow): ShowChannel | null {
  const network = cleanText(raw.network?.name)
  if (network !== null) return { kind: 'network', name: network }
  const web = cleanText(raw.webChannel?.name)
  return web === null ? null : { kind: 'web', name: web }
}

export function toShow(raw: TvmazeShow): Show {
  const premiered = raw.premiered ?? ''
  const average = raw.rating?.average
  const days = Array.isArray(raw.schedule?.days) ? raw.schedule.days : []

  return {
    id: raw.id,
    name: cleanText(raw.name) ?? 'Untitled',
    posterUrl: raw.image?.medium ?? raw.image?.original ?? null,
    rating: typeof average === 'number' ? average : null,
    year: /^\d{4}/.test(premiered) ? Number(premiered.slice(0, 4)) : null,
    genres: raw.genres ?? [],
    language: cleanText(raw.language),
    status: cleanText(raw.status),
    channel: toChannel(raw),
    runtime: positiveNumber(raw.runtime) ?? positiveNumber(raw.averageRuntime),
    schedule: {
      days: days.map(cleanText).filter((day): day is string => day !== null),
      time: cleanText(raw.schedule?.time),
    },
    summary: stripHtml(raw.summary),
    officialSite: httpUrl(raw.officialSite),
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
