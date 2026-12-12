import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { HERO_SLIDE_MS } from './components/Hero'
import { SEARCH_DEBOUNCE_MS } from './hooks/useShowSearch'
import { mockFetch, rawShow, rawShows } from './test/fetchMock'

const cards = () => screen.queryAllByRole('article')
const skeletons = () => screen.queryAllByTestId('show-skeleton')
const showMoreButton = () => screen.getByRole('button', { name: /show more|loading/i })
const tryAgainButton = () => screen.getByRole('button', { name: /try again/i })

async function answer(call: { respond: (data: unknown, status?: number) => void }, data: unknown, status = 200) {
  await act(async () => {
    call.respond(data, status)
  })
}

describe('App', () => {
  it('shows the layout and 20 skeletons while the first page loads', () => {
    mockFetch()
    render(<App />)

    expect(screen.getByRole('banner')).toHaveTextContent('PrimeSerials')
    expect(screen.getByRole('heading', { level: 1, name: 'Discover TV shows' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent('PrimeSerials · Data from TVmaze (CC BY-SA)')
    expect(skeletons()).toHaveLength(20)
    expect(screen.getByRole('status')).toHaveTextContent('Loading shows…')
    expect(cards()).toHaveLength(0)
  })

  it('links the logo to the app base URL, not to the site root', () => {
    vi.stubEnv('BASE_URL', '/ClaudeHomeWork/')
    mockFetch()
    render(<App />)

    expect(within(screen.getByRole('banner')).getByRole('link', { name: 'PrimeSerials' })).toHaveAttribute(
      'href',
      '/ClaudeHomeWork/',
    )
  })

  it('renders 20 cards with poster, name, rating, year, genres and placeholders', async () => {
    const { calls } = mockFetch()
    render(<App />)
    expect(calls[0].url).toBe('https://api.tvmaze.com/shows?page=0')

    await answer(calls[0], [
      rawShow(1, { genres: ['Drama', 'Comedy', 'Crime', 'Horror', 'Music'], rating: { average: 8.25 } }),
      rawShow(2, { image: null, rating: { average: null }, premiered: null, genres: [] }),
      ...rawShows(3, 30),
    ])

    expect(skeletons()).toHaveLength(0)
    expect(cards()).toHaveLength(20)

    const full = within(cards()[0])
    expect(full.getByRole('heading', { name: 'Show 1' })).toBeInTheDocument()
    expect(full.getByRole('img', { name: 'Show 1 poster' })).toHaveAttribute(
      'src',
      'https://static.tvmaze.com/1.jpg',
    )
    expect(full.getByLabelText('Rating 8.3')).toHaveTextContent('8.3')
    expect(full.getByText('2013')).toBeInTheDocument()
    const genres = within(full.getByRole('list', { name: 'Genres' })).getAllByRole('listitem')
    expect(genres.map((item) => item.textContent)).toEqual(['Drama', 'Comedy', 'Crime', '+2'])

    const empty = within(cards()[1])
    expect(empty.getByRole('img', { name: 'No poster for Show 2' })).toBeInTheDocument()
    expect(empty.getByLabelText('No rating')).toHaveTextContent('N/A')
    expect(empty.getByText('TBA')).toBeInTheDocument()
    expect(empty.queryByRole('list', { name: 'Genres' })).not.toBeInTheDocument()
  })

  it('switches to the placeholder when the poster fails to load', async () => {
    const { calls } = mockFetch()
    render(<App />)
    await answer(calls[0], rawShows(1, 20))

    fireEvent.error(screen.getByRole('img', { name: 'Show 1 poster' }))

    expect(screen.queryByRole('img', { name: 'Show 1 poster' })).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'No poster for Show 1' })).toBeInTheDocument()
  })

  it('"Show more" reveals 20 more cards from the buffer without a request', async () => {
    const user = userEvent.setup()
    const { fn, calls } = mockFetch()
    render(<App />)
    await answer(calls[0], rawShows(1, 45))

    await user.click(showMoreButton())

    expect(cards()).toHaveLength(40)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('"Show more" loads the next API page when the buffer is short, once per click burst', async () => {
    const { fn, calls } = mockFetch()
    render(<App />)
    await answer(calls[0], rawShows(1, 25))

    const button = showMoreButton()
    act(() => {
      // Two clicks before React re-renders: only the in-flight guard can stop the second one.
      button.click()
      button.click()
    })

    expect(fn).toHaveBeenCalledTimes(2)
    expect(calls[1].url).toBe('https://api.tvmaze.com/shows?page=1')
    expect(showMoreButton()).toBeDisabled()
    expect(showMoreButton()).toHaveTextContent('Loading…')
    expect(cards()).toHaveLength(20)

    await answer(calls[1], rawShows(26, 25))

    expect(cards()).toHaveLength(40)
    expect(showMoreButton()).toBeEnabled()
  })

  it('lets the user load the next page when the first page is empty', async () => {
    const { fn, calls } = mockFetch()
    render(<App />)
    await answer(calls[0], [])

    expect(cards()).toHaveLength(0)
    expect(skeletons()).toHaveLength(0)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    const button = screen.getByRole('button', { name: 'Show more' })
    act(() => {
      button.click()
    })

    expect(fn).toHaveBeenCalledTimes(2)
    expect(calls[1].url).toBe('https://api.tvmaze.com/shows?page=1')
    expect(showMoreButton()).toBeDisabled()
    expect(showMoreButton()).toHaveTextContent('Loading…')
    expect(skeletons()).toHaveLength(0)

    await answer(calls[1], rawShows(251, 25))

    expect(cards()).toHaveLength(20)
    expect(showMoreButton()).toBeEnabled()
  })

  it('does not repeat cards when pages overlap, and shows the end after 404', async () => {
    const user = userEvent.setup()
    const { calls } = mockFetch()
    render(<App />)
    await answer(calls[0], rawShows(1, 25))

    await user.click(showMoreButton())
    await answer(calls[1], rawShows(21, 25)) // ids 21–25 are duplicates

    expect(cards()).toHaveLength(40)
    expect(screen.getAllByRole('heading', { name: 'Show 21' })).toHaveLength(1)

    await user.click(showMoreButton())
    expect(calls[2].url).toBe('https://api.tvmaze.com/shows?page=2')
    await answer(calls[2], null, 404)

    const names = cards().map((card) => within(card).getByRole('heading').textContent)
    expect(names).toHaveLength(45)
    expect(new Set(names).size).toBe(45)
    expect(screen.getByText("You've reached the end.")).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /show more/i })).not.toBeInTheDocument()
  })

  it('shows an error on the first load and "Try again" repeats the same request once', async () => {
    const { fn, calls } = mockFetch()
    render(<App />)
    await answer(calls[0], null, 503)

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Could not load shows')
    expect(alert).toHaveTextContent('Reason: HTTP 503')
    expect(skeletons()).toHaveLength(0)

    const button = tryAgainButton()
    act(() => {
      button.click()
      button.click()
    })
    expect(fn).toHaveBeenCalledTimes(2)
    expect(calls[1].url).toBe('https://api.tvmaze.com/shows?page=0')
    expect(tryAgainButton()).toBeDisabled()

    await answer(calls[1], rawShows(1, 25))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(cards()).toHaveLength(20)
  })

  it('keeps shown cards when "Show more" fails and retries the failed page', async () => {
    const user = userEvent.setup()
    const { calls } = mockFetch()
    render(<App />)
    await answer(calls[0], rawShows(1, 25))

    await user.click(showMoreButton())
    await act(async () => {
      calls[1].fail(new TypeError('Failed to fetch'))
    })

    expect(screen.getByRole('alert')).toHaveTextContent('Reason: Network error')
    expect(cards()).toHaveLength(20)
    expect(screen.queryByRole('button', { name: /show more/i })).not.toBeInTheDocument()

    await user.click(tryAgainButton())
    expect(calls[2].url).toBe('https://api.tvmaze.com/shows?page=1')
    await answer(calls[2], rawShows(26, 25))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(cards()).toHaveLength(40)
  })

  it('treats HTTP 429 as an error, not as the end, and does not retry by itself', async () => {
    const { fn, calls } = mockFetch()
    render(<App />)
    await answer(calls[0], null, 429)

    expect(screen.getByRole('alert')).toHaveTextContent('Reason: HTTP 429')
    expect(screen.queryByText("You've reached the end.")).not.toBeInTheDocument()

    await act(() => new Promise((resolve) => setTimeout(resolve, 100)))
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('loads correctly under StrictMode when the first request is aborted', async () => {
    const { fn, calls } = mockFetch()
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    )

    expect(fn).toHaveBeenCalledTimes(2)
    expect(calls[0].signal?.aborted).toBe(true)
    expect(calls[1].signal?.aborted).toBe(false)

    await answer(calls[1], rawShows(1, 25))

    expect(cards()).toHaveLength(20)
    expect(skeletons()).toHaveLength(0)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'TV shows' })).toHaveAttribute('aria-busy', 'false')
  })

  it('ignores a late response from an aborted request', async () => {
    const user = userEvent.setup()
    const { calls } = mockFetch({ honorAbort: false })
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    )

    await answer(calls[1], rawShows(1, 45))
    await answer(calls[0], rawShows(1001, 25)) // stale: from the aborted first effect run

    expect(cards()).toHaveLength(20)
    expect(screen.queryByRole('heading', { name: 'Show 1001' })).not.toBeInTheDocument()

    await user.click(showMoreButton())
    expect(cards()).toHaveLength(40)
    expect(screen.queryByRole('heading', { name: 'Show 1001' })).not.toBeInTheDocument()
  })
})

describe('App search', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  const searchInput = () => screen.getByRole('searchbox', { name: 'Search shows' })
  const type = (value: string) => fireEvent.change(searchInput(), { target: { value } })
  const advance = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms)
    })
  const found = (id: number, name: string) => ({ score: 0.9, show: rawShow(id, { name }) })
  const cardNames = () => cards().map((card) => within(card).getByRole('heading').textContent)

  /** Renders the app with fake timers and answers the first catalog page with 45 shows. */
  async function renderWithCatalog(options?: { honorAbort?: boolean }) {
    vi.useFakeTimers()
    const mock = mockFetch(options)
    render(<App />)
    await answer(mock.calls[0], rawShows(1, 45))
    return mock
  }

  it('shows the search field above the catalog', async () => {
    await renderWithCatalog()

    const input = searchInput()
    expect(input).toHaveAttribute('placeholder', 'Search by show name…')
    expect(
      input.compareDocumentPosition(screen.getByRole('region', { name: 'TV shows' })) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('searches after the debounce and shows only the found shows', async () => {
    const { fn, calls } = await renderWithCatalog()

    type('girls')
    advance(SEARCH_DEBOUNCE_MS - 1)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(skeletons()).toHaveLength(10)
    expect(screen.getByRole('status')).toHaveTextContent('Searching…')

    advance(1)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(calls[1].url).toBe('https://api.tvmaze.com/search/shows?q=girls')

    await answer(calls[1], [found(139, 'Girls'), found(525, 'Gilmore Girls')])

    expect(cardNames()).toEqual(['Girls', 'Gilmore Girls'])
    expect(skeletons()).toHaveLength(0)
    expect(screen.queryByRole('region', { name: 'TV shows' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /show more/i })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Search results' })).toHaveAttribute('aria-busy', 'false')
  })

  it('sends one request for fast typing, with the last query', async () => {
    const { fn, calls } = await renderWithCatalog()

    type('g')
    advance(100)
    type('gi')
    advance(100)
    type('gir ')
    advance(SEARCH_DEBOUNCE_MS)

    expect(fn).toHaveBeenCalledTimes(2)
    expect(calls[1].url).toBe('https://api.tvmaze.com/search/shows?q=gir')
  })

  it('aborts the older search and ignores its late answer', async () => {
    const { calls } = await renderWithCatalog({ honorAbort: false })

    type('girls')
    advance(SEARCH_DEBOUNCE_MS)
    type('office')
    expect(calls[1].signal?.aborted).toBe(true)
    advance(SEARCH_DEBOUNCE_MS)

    await answer(calls[2], [found(526, 'The Office')])
    await answer(calls[1], [found(139, 'Girls')])

    expect(cardNames()).toEqual(['The Office'])
  })

  it('shows a message instead of cards when nothing is found', async () => {
    const { calls } = await renderWithCatalog()

    type('  zzzz ')
    advance(SEARCH_DEBOUNCE_MS)
    await answer(calls[1], [])

    expect(cards()).toHaveLength(0)
    expect(screen.getByRole('status')).toHaveTextContent('No shows found for “zzzz”.')
    expect(screen.getByText('Check the spelling or try another name.')).toBeInTheDocument()
  })

  it.each([
    ['the clear button', () => fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))],
    ['Escape', () => fireEvent.keyDown(searchInput(), { key: 'Escape' })],
    ['deleting the text', () => type('')],
  ])('restores the catalog as it was after clearing with %s', async (_, clear) => {
    const { fn, calls } = await renderWithCatalog()
    act(() => {
      showMoreButton().click()
    })
    expect(cards()).toHaveLength(40)

    type('girls')
    advance(SEARCH_DEBOUNCE_MS)
    await answer(calls[1], [found(139, 'Girls')])
    expect(cards()).toHaveLength(1)

    clear()

    expect(searchInput()).toHaveValue('')
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument()
    expect(cards()).toHaveLength(40)
    expect(showMoreButton()).toHaveTextContent('Show more')
    advance(SEARCH_DEBOUNCE_MS)
    expect(fn).toHaveBeenCalledTimes(2)

    act(() => {
      showMoreButton().click()
    })
    await answer(calls[2], rawShows(46, 25))
    expect(calls[2].url).toBe('https://api.tvmaze.com/shows?page=1')
    expect(cards()).toHaveLength(60)
  })

  it('moves focus back to the field after the clear button', async () => {
    await renderWithCatalog()
    type('girls')

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))

    expect(searchInput()).toHaveFocus()
  })

  it('keeps the catalog for a whitespace-only query and sends no search', async () => {
    const { fn } = await renderWithCatalog()

    type('   ')
    advance(SEARCH_DEBOUNCE_MS)

    expect(fn).toHaveBeenCalledTimes(1)
    expect(cards()).toHaveLength(20)
    expect(screen.getByRole('region', { name: 'TV shows' })).toBeInTheDocument()
  })

  it('shows a search error and "Try again" repeats the same search', async () => {
    const { fn, calls } = await renderWithCatalog()

    type('girls')
    advance(SEARCH_DEBOUNCE_MS)
    await answer(calls[1], null, 503)

    expect(screen.getByRole('alert')).toHaveTextContent('Reason: HTTP 503')
    expect(cards()).toHaveLength(0)

    fireEvent.click(tryAgainButton())
    expect(tryAgainButton()).toBeDisabled()
    advance(SEARCH_DEBOUNCE_MS)
    expect(fn).toHaveBeenCalledTimes(3)
    expect(calls[2].url).toBe('https://api.tvmaze.com/search/shows?q=girls')

    await answer(calls[2], [found(139, 'Girls')])

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(cardNames()).toEqual(['Girls'])
  })

  it('does not show the old result while the same query is searched again', async () => {
    const { calls } = await renderWithCatalog()

    type('lost')
    advance(SEARCH_DEBOUNCE_MS)
    await answer(calls[1], null, 503)
    expect(screen.getByRole('alert')).toHaveTextContent('Reason: HTTP 503')

    type('')
    type('lost')

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(skeletons()).toHaveLength(10)
    expect(screen.getByRole('status')).toHaveTextContent('Searching…')

    advance(SEARCH_DEBOUNCE_MS)
    expect(calls[2].url).toBe('https://api.tvmaze.com/search/shows?q=lost')
    expect(skeletons()).toHaveLength(10)

    await answer(calls[2], [found(123, 'Lost')])
    expect(cardNames()).toEqual(['Lost'])
  })

  it('searches correctly under StrictMode', async () => {
    vi.useFakeTimers()
    const { fn, calls } = mockFetch()
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
    await answer(calls[1], rawShows(1, 25))

    type('girls')
    advance(SEARCH_DEBOUNCE_MS)
    expect(fn).toHaveBeenCalledTimes(3)
    await answer(calls[2], [found(139, 'Girls')])

    expect(cardNames()).toEqual(['Girls'])
    expect(screen.queryByText('Searching…')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Search results' })).toHaveAttribute('aria-busy', 'false')
  })
})

describe('App hero showcase', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  const hero = () => within(screen.getByRole('region', { name: 'Featured shows' }))
  const rated = (id: number, average: number) => rawShow(id, { name: `Show ${id}`, rating: { average } })

  it('features the best-rated loaded shows and rotates them without new requests', async () => {
    vi.useFakeTimers()
    const { fn, calls } = mockFetch()
    render(<App />)
    expect(hero().queryByRole('button')).not.toBeInTheDocument()

    await answer(calls[0], [rated(1, 6), rated(2, 9.2), rated(3, 8.7), ...rawShows(4, 20)])

    expect(hero().getByRole('heading', { level: 1, name: 'Discover TV shows' })).toBeInTheDocument()
    expect(hero().getByText('Show 2')).toBeInTheDocument()
    expect(hero().getAllByRole('button')).toHaveLength(5)
    expect(hero().getByRole('button', { name: 'Feature Show 2' })).toHaveAttribute('aria-current', 'true')

    act(() => {
      vi.advanceTimersByTime(HERO_SLIDE_MS)
    })
    expect(hero().getByText('Show 3')).toBeInTheDocument()

    fireEvent.click(hero().getByRole('button', { name: 'Feature Show 2' }))
    expect(hero().getByText('Show 2')).toBeInTheDocument()

    expect(fn).toHaveBeenCalledTimes(1)
    // The hero posters are decorative, so each show has one poster image: the card.
    expect(screen.getAllByRole('img', { name: 'Show 2 poster' })).toHaveLength(1)
  })

  it('stops rotating while the mouse is over the showcase', async () => {
    vi.useFakeTimers()
    const { calls } = mockFetch()
    render(<App />)
    await answer(calls[0], [rated(1, 9), rated(2, 8), ...rawShows(3, 20)])

    fireEvent.pointerEnter(screen.getByRole('region', { name: 'Featured shows' }), { pointerType: 'mouse' })
    act(() => {
      vi.advanceTimersByTime(HERO_SLIDE_MS * 2)
    })
    expect(hero().getByText('Show 1')).toBeInTheDocument()

    fireEvent.pointerLeave(screen.getByRole('region', { name: 'Featured shows' }), { pointerType: 'mouse' })
    act(() => {
      vi.advanceTimersByTime(HERO_SLIDE_MS)
    })
    expect(hero().getByText('Show 2')).toBeInTheDocument()
  })

  it('keeps rotating after a touch on the showcase', async () => {
    vi.useFakeTimers()
    const { calls } = mockFetch()
    render(<App />)
    await answer(calls[0], [rated(1, 9), rated(2, 8), ...rawShows(3, 20)])

    // A tap: the browser sends pointer and compatibility mouse events, often without a leave.
    const region = screen.getByRole('region', { name: 'Featured shows' })
    fireEvent.pointerEnter(region, { pointerType: 'touch' })
    fireEvent.mouseEnter(region)
    act(() => {
      vi.advanceTimersByTime(HERO_SLIDE_MS)
    })
    expect(hero().getByText('Show 2')).toBeInTheDocument()
  })
})

describe('App theme', () => {
  const html = () => document.documentElement

  it('starts in the light theme when nothing is saved and the OS prefers light', () => {
    mockFetch()
    render(<App />)

    expect(html()).not.toHaveClass('dark')
    const toggle = screen.getByRole('button', { name: 'Switch to dark theme' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
  })

  it('switches the theme and saves it in localStorage', async () => {
    const user = userEvent.setup()
    mockFetch()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    expect(html()).toHaveClass('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }))
    expect(html()).not.toHaveClass('dark')
    expect(localStorage.getItem('theme')).toBe('light')
  })

  it('keeps the saved theme after a reload', async () => {
    const user = userEvent.setup()
    mockFetch()
    const { unmount } = render(<App />)
    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    unmount()

    // A reload starts from a fresh document: only localStorage is left.
    html().classList.remove('dark')
    mockFetch()
    render(<App />)

    expect(html()).toHaveClass('dark')
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('App show details', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  const dialog = () => screen.getByRole('dialog')
  const queryDialog = () => screen.queryByRole('dialog')
  const cardButton = (name: string) => screen.getByRole('button', { name })

  const fullShow = rawShow(1, {
    name: 'Under the Dome',
    genres: ['Drama', 'Science-Fiction', 'Thriller', 'Mystery'],
    rating: { average: 6.5 },
    premiered: '2013-06-24',
    language: 'English',
    status: 'Ended',
    runtime: 60,
    schedule: { time: '22:00', days: ['Thursday'] },
    network: { name: 'CBS' },
    summary: '<p><b>Under the Dome</b> is the story of a small town &amp; its people.</p>',
    officialSite: 'http://www.cbs.com/shows/under-the-dome/',
  })
  const emptyShow = rawShow(2, {
    name: 'Bare Show',
    image: null,
    rating: { average: null },
    premiered: null,
    genres: [],
    language: null,
    status: '',
    runtime: null,
    averageRuntime: null,
    schedule: { time: '', days: [] },
    network: null,
    webChannel: null,
    summary: '<p></p>',
    officialSite: null,
  })

  async function renderCatalog() {
    const mock = mockFetch()
    render(<App />)
    await answer(mock.calls[0], [fullShow, emptyShow, ...rawShows(3, 20)])
    return mock
  }

  /** No "undefined", "null" or empty labels and values in the dialog. */
  function expectNoEmptyValues() {
    const text = dialog().textContent ?? ''
    expect(text).not.toMatch(/undefined|null/i)
    for (const item of dialog().querySelectorAll('dt, dd, li, h2, p')) {
      expect(item.textContent?.trim()).not.toBe('')
    }
  }

  it('opens the details of a catalog card without a new request', async () => {
    const user = userEvent.setup()
    const { fn } = await renderCatalog()

    await user.click(cardButton('Under the Dome'))

    const details = within(dialog())
    expect(dialog()).toHaveAttribute('aria-modal', 'true')
    expect(dialog()).toHaveAccessibleName('Under the Dome')
    expect(details.getByRole('img', { name: 'Under the Dome poster' })).toHaveAttribute(
      'src',
      'https://static.tvmaze.com/1.jpg',
    )
    expect(details.getByLabelText('Rating 6.5')).toHaveTextContent('6.5')
    expect(details.getByLabelText('Premiere year')).toHaveTextContent('2013')
    const genres = within(details.getByRole('list', { name: 'Genres' })).getAllByRole('listitem')
    expect(genres.map((item) => item.textContent)).toEqual(['Drama', 'Science-Fiction', 'Thriller', 'Mystery'])

    const terms = dialog().querySelectorAll('dt')
    const values = dialog().querySelectorAll('dd')
    expect(Array.from(terms, (term) => term.textContent)).toEqual([
      'Status',
      'Language',
      'Network',
      'Runtime',
      'Schedule',
      'Official site',
    ])
    expect(Array.from(values, (value) => value.textContent)).toEqual([
      'Ended',
      'English',
      'CBS',
      '60 min',
      'Thursday at 22:00',
      'www.cbs.com',
    ])
    expect(details.getByRole('link', { name: 'www.cbs.com' })).toHaveAttribute(
      'href',
      'http://www.cbs.com/shows/under-the-dome/',
    )
    expect(details.getByText('Under the Dome is the story of a small town & its people.')).toBeInTheDocument()
    expect(dialog().innerHTML).not.toContain('&lt;')
    expectNoEmptyValues()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('clamps the card title inside the button, so a long title is cut to two lines', async () => {
    await renderCatalog()

    // Chrome makes a direct child of a line-clamp box inline-block, which the clamp counts as one line.
    // So the clamp must sit on the text itself, not on the h3 around the button.
    const button = cardButton('Under the Dome')
    expect(button.closest('h3')).not.toHaveClass('line-clamp-2')
    expect(within(button).getByText('Under the Dome')).toHaveClass('line-clamp-2')
  })

  it('shows placeholders and hides rows for a show without optional data', async () => {
    const user = userEvent.setup()
    await renderCatalog()

    await user.click(cardButton('Bare Show'))

    const details = within(dialog())
    expect(details.getByRole('heading', { name: 'Bare Show' })).toBeInTheDocument()
    expect(details.getByRole('img', { name: 'No poster for Bare Show' })).toBeInTheDocument()
    expect(details.getByLabelText('No rating')).toHaveTextContent('N/A')
    expect(details.getByLabelText('Premiere year')).toHaveTextContent('TBA')
    expect(details.getByText('No description available.')).toBeInTheDocument()
    expect(details.queryByRole('list', { name: 'Genres' })).not.toBeInTheDocument()
    expect(dialog().querySelector('dl')).toBeNull()
    expectNoEmptyValues()
  })

  it('closes with the close button and moves focus back to the card', async () => {
    const user = userEvent.setup()
    await renderCatalog()
    await user.click(cardButton('Under the Dome'))
    expect(screen.getByRole('button', { name: 'Close details' })).toHaveFocus()
    expect(document.body.style.overflow).toBe('hidden')

    await user.click(screen.getByRole('button', { name: 'Close details' }))

    expect(queryDialog()).not.toBeInTheDocument()
    expect(cardButton('Under the Dome')).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
  })

  it('closes with the Escape key', async () => {
    const user = userEvent.setup()
    await renderCatalog()
    await user.click(cardButton('Under the Dome'))

    await user.keyboard('{Escape}')

    expect(queryDialog()).not.toBeInTheDocument()
  })

  it('closes on a click on the backdrop, but not on a click inside the dialog', async () => {
    const user = userEvent.setup()
    await renderCatalog()
    await user.click(cardButton('Under the Dome'))

    await user.click(within(dialog()).getByRole('heading', { name: 'Under the Dome' }))
    expect(dialog()).toBeInTheDocument()

    await user.click(screen.getByTestId('show-details-overlay'))
    expect(queryDialog()).not.toBeInTheDocument()
  })

  it('keeps Tab focus inside the dialog', async () => {
    const user = userEvent.setup()
    await renderCatalog()
    await user.click(cardButton('Under the Dome'))
    const close = screen.getByRole('button', { name: 'Close details' })
    const link = within(dialog()).getByRole('link', { name: 'www.cbs.com' })

    await user.tab()
    expect(link).toHaveFocus()
    await user.tab()
    expect(close).toHaveFocus()
    await user.tab({ shift: true })
    expect(link).toHaveFocus()
  })

  it('opens the details of a search result', async () => {
    vi.useFakeTimers()
    const { calls } = mockFetch()
    render(<App />)
    await answer(calls[0], rawShows(1, 20))

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search shows' }), { target: { value: 'girls' } })
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
    })
    await answer(calls[1], [
      { score: 0.9, show: rawShow(139, { name: 'Girls', status: 'Ended', webChannel: { name: 'HBO Max' } }) },
    ])

    fireEvent.click(cardButton('Girls'))

    const details = within(dialog())
    expect(details.getByRole('heading', { name: 'Girls' })).toBeInTheDocument()
    expect(details.getByText('Ended')).toBeInTheDocument()
    expect(details.getByText('Web channel')).toBeInTheDocument()
    expect(details.getByText('HBO Max')).toBeInTheDocument()
    expectNoEmptyValues()
  })
})
