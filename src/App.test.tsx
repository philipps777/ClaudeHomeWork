import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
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
