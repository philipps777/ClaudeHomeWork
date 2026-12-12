import { describe, expect, it } from 'vitest'
import { toShow } from '../api/tvmaze'
import { rawShow } from '../test/fetchMock'
import { detailRows, formatRuntime, formatSchedule } from './showDetails'

describe('formatRuntime', () => {
  it('formats minutes and returns null when unknown', () => {
    expect(formatRuntime(60)).toBe('60 min')
    expect(formatRuntime(null)).toBeNull()
  })
})

describe('formatSchedule', () => {
  it.each([
    [['Monday', 'Thursday'], '21:00', 'Monday, Thursday at 21:00'],
    [['Monday'], null, 'Monday'],
    [[], '21:00', '21:00'],
    [[], null, null],
  ])('days %j and time %s → %s', (days, time, expected) => {
    expect(formatSchedule({ days, time })).toBe(expected)
  })
})

describe('detailRows', () => {
  it('lists only the fields that have a value', () => {
    const full = toShow(
      rawShow(1, {
        status: 'Running',
        language: 'English',
        webChannel: { name: 'Netflix' },
        runtime: 50,
        schedule: { time: '', days: ['Friday'] },
        officialSite: 'https://www.netflix.com/title/1',
      }),
    )
    expect(detailRows(full)).toEqual([
      { label: 'Status', value: 'Running' },
      { label: 'Language', value: 'English' },
      { label: 'Web channel', value: 'Netflix' },
      { label: 'Runtime', value: '50 min' },
      { label: 'Schedule', value: 'Friday' },
      { label: 'Official site', value: 'www.netflix.com', href: 'https://www.netflix.com/title/1' },
    ])
    expect(detailRows(toShow(rawShow(2)))).toEqual([])
  })
})
