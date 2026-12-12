import type { Show } from '../api/tvmaze'

/** "60 min", or null when the runtime is unknown. */
export function formatRuntime(minutes: number | null): string | null {
  return minutes === null ? null : `${minutes} min`
}

/** "Monday, Thursday at 21:00", "Monday", "21:00", or null when nothing is known. */
export function formatSchedule(schedule: Show['schedule']): string | null {
  const days = schedule.days.join(', ')
  if (days !== '' && schedule.time !== null) return `${days} at ${schedule.time}`
  if (days !== '') return days
  return schedule.time
}

export interface DetailRow {
  label: string
  value: string
  href?: string
}

/** The rows of the details list. Rows without a value are left out. */
export function detailRows(show: Show): DetailRow[] {
  const rows: Array<DetailRow | null> = [
    show.status === null ? null : { label: 'Status', value: show.status },
    show.language === null ? null : { label: 'Language', value: show.language },
    show.channel === null
      ? null
      : { label: show.channel.kind === 'network' ? 'Network' : 'Web channel', value: show.channel.name },
    nullableRow('Runtime', formatRuntime(show.runtime)),
    nullableRow('Schedule', formatSchedule(show.schedule)),
    show.officialSite === null
      ? null
      : { label: 'Official site', value: new URL(show.officialSite).hostname, href: show.officialSite },
  ]
  return rows.filter((row): row is DetailRow => row !== null)
}

function nullableRow(label: string, value: string | null): DetailRow | null {
  return value === null ? null : { label, value }
}
