import { describe, expect, it } from 'vitest'
import { toShow } from '../api/tvmaze'
import { rawShow } from '../test/fetchMock'
import { pickFeatured } from './featuredShows'

const show = (id: number, rating: number | null, hasPoster = true) =>
  toShow(rawShow(id, { rating: { average: rating }, image: hasPoster ? { medium: `p${id}`, original: null } : null }))

describe('pickFeatured', () => {
  it('takes the best-rated shows with a poster, up to the limit', () => {
    const shows = [show(1, 7), show(2, 9.5, false), show(3, 8.8), show(4, null), show(5, 9.1), show(6, 6)]
    expect(pickFeatured(shows, 3).map((s) => s.id)).toEqual([5, 3, 1])
  })

  it('puts shows without a rating last and keeps the order for equal ratings', () => {
    const shows = [show(1, null), show(2, 8), show(3, 8)]
    expect(pickFeatured(shows).map((s) => s.id)).toEqual([2, 3, 1])
  })

  it('returns an empty list when no show has a poster', () => {
    expect(pickFeatured([show(1, 9, false)])).toEqual([])
  })
})
