import { describe, expect, it, vi } from 'vitest'
import { fakeResponse, rawShow } from '../test/fetchMock'
import { ApiError, fetchShowsPage, toShow } from './tvmaze'

describe('toShow', () => {
  it('maps a show with full data', () => {
    expect(
      toShow(rawShow(1, { genres: ['Drama', 'Thriller'], rating: { average: 8.25 } })),
    ).toEqual({
      id: 1,
      name: 'Show 1',
      posterUrl: 'https://static.tvmaze.com/1.jpg',
      rating: 8.25,
      year: 2013,
      genres: ['Drama', 'Thriller'],
    })
  })

  it('maps missing image, rating, premiere date and genres to placeholders', () => {
    expect(
      toShow(rawShow(2, { image: null, rating: { average: null }, premiered: null, genres: [] })),
    ).toMatchObject({ posterUrl: null, rating: null, year: null, genres: [] })
    expect(toShow(rawShow(3, { rating: null, genres: null }))).toMatchObject({
      rating: null,
      genres: [],
    })
  })

  it('falls back to the original image when there is no medium one', () => {
    expect(toShow(rawShow(4, { image: { medium: null, original: 'https://x/o.jpg' } })).posterUrl).toBe(
      'https://x/o.jpg',
    )
  })
})

describe('fetchShowsPage', () => {
  it('requests the given page and maps the shows', async () => {
    const fetchFn = vi.fn(async () => fakeResponse([rawShow(1), rawShow(2)]))
    vi.stubGlobal('fetch', fetchFn)

    const result = await fetchShowsPage(3)

    expect(fetchFn).toHaveBeenCalledWith('https://api.tvmaze.com/shows?page=3', { signal: undefined })
    expect(result.isLastPage).toBe(false)
    expect(result.shows.map((show) => show.id)).toEqual([1, 2])
  })

  it('treats HTTP 404 as the end of the catalog', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => fakeResponse({ status: 404 }, 404)))
    await expect(fetchShowsPage(999)).resolves.toEqual({ shows: [], isLastPage: true })
  })

  it.each([500, 503, 429])('throws ApiError("HTTP %i") for other error statuses', async (status) => {
    vi.stubGlobal('fetch', vi.fn(async () => fakeResponse(null, status)))
    const promise = fetchShowsPage(0)
    await expect(promise).rejects.toBeInstanceOf(ApiError)
    await expect(promise).rejects.toThrow(`HTTP ${status}`)
  })

  it('throws ApiError("Network error") when fetch fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))))
    await expect(fetchShowsPage(0)).rejects.toThrow(new ApiError('Network error'))
  })

  it('passes an abort through as AbortError, not as ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new DOMException('Aborted', 'AbortError'))),
    )
    await expect(fetchShowsPage(0)).rejects.toMatchObject({ name: 'AbortError' })
  })
})
