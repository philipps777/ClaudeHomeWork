import { describe, expect, it } from 'vitest'
import { toShow } from '../api/tvmaze'
import { rawShow } from '../test/fetchMock'
import { mergeUnique } from './useShowCatalog'

const show = (id: number) => toShow(rawShow(id))

describe('mergeUnique', () => {
  it('appends only shows with new ids and keeps the order', () => {
    const merged = mergeUnique([show(1), show(2)], [show(2), show(3), show(1), show(4)])
    expect(merged.map((s) => s.id)).toEqual([1, 2, 3, 4])
  })

  it('drops duplicates inside the incoming list', () => {
    expect(mergeUnique([], [show(5), show(5)]).map((s) => s.id)).toEqual([5])
  })

  it('returns the same array when nothing is new', () => {
    const existing = [show(1)]
    expect(mergeUnique(existing, [show(1)])).toBe(existing)
  })
})
