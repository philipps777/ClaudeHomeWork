import { describe, expect, it, vi } from 'vitest'
import { fakeResponse, rawShow } from '../test/fetchMock'
import { ApiError, fetchShowsPage, searchShows, toShow } from './tvmaze'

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
      language: null,
      status: null,
      channel: null,
      runtime: null,
      schedule: { days: [], time: null },
      summary: null,
      officialSite: null,
    })
  })

  it('maps the detail fields', () => {
    expect(
      toShow(
        rawShow(5, {
          language: 'English',
          status: 'Ended',
          runtime: 60,
          averageRuntime: 58,
          schedule: { time: '22:00', days: ['Thursday', 'Friday'] },
          network: { name: 'CBS' },
          webChannel: { name: 'Paramount+' },
          summary: '<p><b>Under the Dome</b> is the story of a small town.</p>',
          officialSite: 'http://www.cbs.com/shows/under-the-dome/',
        }),
      ),
    ).toMatchObject({
      language: 'English',
      status: 'Ended',
      channel: { kind: 'network', name: 'CBS' },
      runtime: 60,
      schedule: { days: ['Thursday', 'Friday'], time: '22:00' },
      summary: 'Under the Dome is the story of a small town.',
      officialSite: 'http://www.cbs.com/shows/under-the-dome/',
    })
  })

  it('maps null, empty and blank detail fields to null', () => {
    expect(
      toShow(
        rawShow(6, {
          name: '   ',
          language: '',
          status: '  ',
          runtime: null,
          averageRuntime: 0,
          schedule: { time: '', days: ['', ' ', 'Monday'] },
          network: { name: '' },
          webChannel: null,
          summary: '<p></p>',
          officialSite: '',
        }),
      ),
    ).toMatchObject({
      name: 'Untitled',
      language: null,
      status: null,
      channel: null,
      runtime: null,
      schedule: { days: ['Monday'], time: null },
      summary: null,
      officialSite: null,
    })
    expect(toShow(rawShow(7, { schedule: null, network: null, summary: null }))).toMatchObject({
      schedule: { days: [], time: null },
      channel: null,
      summary: null,
    })
  })

  it('strips HTML tags, decodes entities and keeps paragraphs in the summary', () => {
    expect(
      toShow(rawShow(8, { summary: '<p><b>A</b> &amp;   B</p><p></p><p>Second<br>line</p>' })).summary,
    ).toBe('A & B\n\nSecond\n\nline')
    expect(toShow(rawShow(9, { summary: '<p> <i> </i> </p>' })).summary).toBeNull()
  })

  it('keeps raw line breaks inside one paragraph as spaces', () => {
    expect(toShow(rawShow(12, { summary: '<p>The story of\na small\r\n  town.</p><p>Next</p>' })).summary).toBe(
      'The story of a small town.\n\nNext',
    )
  })

  it('uses the web channel when there is no network, and the average runtime as a fallback', () => {
    expect(
      toShow(rawShow(10, { network: null, webChannel: { name: 'Netflix' }, runtime: null, averageRuntime: 45 })),
    ).toMatchObject({ channel: { kind: 'web', name: 'Netflix' }, runtime: 45 })
  })

  it.each(['javascript:alert(1)', 'not a url', 'ftp://example.com/'])(
    'drops an official site that is not an http(s) URL: %s',
    (officialSite) => {
      expect(toShow(rawShow(11, { officialSite })).officialSite).toBeNull()
    },
  )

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

describe('searchShows', () => {
  it('requests an encoded query and maps the found shows in API order', async () => {
    const fetchFn = vi.fn(async () =>
      fakeResponse([
        { score: 0.9, show: rawShow(526, { name: 'The Office' }) },
        { score: 0.7, show: rawShow(2, { image: null }) },
      ]),
    )
    vi.stubGlobal('fetch', fetchFn)

    const shows = await searchShows('the office & co')

    expect(fetchFn).toHaveBeenCalledWith('https://api.tvmaze.com/search/shows?q=the%20office%20%26%20co', {
      signal: undefined,
    })
    expect(shows.map((show) => show.name)).toEqual(['The Office', 'Show 2'])
    expect(shows[1].posterUrl).toBeNull()
  })

  it('drops repeated shows', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        fakeResponse([
          { score: 0.9, show: rawShow(1) },
          { score: 0.8, show: rawShow(1) },
          { score: 0.7, show: rawShow(2) },
        ]),
      ),
    )
    expect((await searchShows('show')).map((show) => show.id)).toEqual([1, 2])
  })

  it('returns an empty list when nothing matches', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => fakeResponse([])))
    await expect(searchShows('qwzxqwzx')).resolves.toEqual([])
  })

  it.each([404, 429, 500])('throws ApiError("HTTP %i") for error statuses', async (status) => {
    vi.stubGlobal('fetch', vi.fn(async () => fakeResponse(null, status)))
    const promise = searchShows('girls')
    await expect(promise).rejects.toBeInstanceOf(ApiError)
    await expect(promise).rejects.toThrow(`HTTP ${status}`)
  })

  it('throws ApiError("Network error") when fetch fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))))
    await expect(searchShows('girls')).rejects.toThrow(new ApiError('Network error'))
  })

  it('throws ApiError("Invalid response") when the body is not an array', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => fakeResponse({ shows: [] })))
    await expect(searchShows('girls')).rejects.toThrow(new ApiError('Invalid response'))
  })

  it('passes an abort through as AbortError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new DOMException('Aborted', 'AbortError'))),
    )
    await expect(searchShows('girls')).rejects.toMatchObject({ name: 'AbortError' })
  })
})
