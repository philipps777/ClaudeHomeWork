import { vi } from 'vitest'
import type { TvmazeShow } from '../api/tvmaze'

export function rawShow(id: number, overrides: Partial<TvmazeShow> = {}): TvmazeShow {
  return {
    id,
    name: `Show ${id}`,
    premiered: '2013-06-24',
    genres: ['Drama'],
    rating: { average: 7.5 },
    image: { medium: `https://static.tvmaze.com/${id}.jpg`, original: null },
    ...overrides,
  }
}

/** Raw shows with ids from `firstId` to `firstId + count - 1`. */
export function rawShows(firstId: number, count: number): TvmazeShow[] {
  return Array.from({ length: count }, (_, index) => rawShow(firstId + index))
}

export function fakeResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export interface PendingFetch {
  url: string
  signal: AbortSignal | undefined
  respond: (data: unknown, status?: number) => void
  fail: (error: unknown) => void
}

/**
 * Replaces global fetch. Every call stays pending until the test answers it.
 * With `honorAbort` (default) an aborted call rejects with an AbortError, like real fetch.
 */
export function mockFetch({ honorAbort = true } = {}) {
  const calls: PendingFetch[] = []
  const fn = vi.fn(
    (url: string, init?: RequestInit) =>
      new Promise<Response>((resolve, reject) => {
        const signal = init?.signal ?? undefined
        const abortError = () => new DOMException('The operation was aborted.', 'AbortError')
        const onAbort = () => reject(abortError())
        // Like real fetch: a signal that is already aborted rejects at once.
        if (honorAbort && signal?.aborted) {
          reject(abortError())
        } else if (honorAbort) {
          signal?.addEventListener('abort', onAbort, { once: true })
        }
        const settle = () => signal?.removeEventListener('abort', onAbort)
        calls.push({
          url,
          signal,
          respond: (data, status = 200) => {
            settle()
            resolve(fakeResponse(data, status))
          },
          fail: (error) => {
            settle()
            reject(error)
          },
        })
      }),
  )
  vi.stubGlobal('fetch', fn)
  return { fn, calls }
}
