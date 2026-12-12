import type { Show } from '../api/tvmaze'
import { ShowCard } from './ShowCard'
import { ShowCardSkeleton } from './ShowCardSkeleton'

interface ShowGridProps {
  shows: Show[]
  skeletonCount: number
  onSelect: (show: Show) => void
}

export function ShowGrid({ shows, skeletonCount, onSelect }: ShowGridProps) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
      {shows.map((show) => (
        <ShowCard key={show.id} show={show} onSelect={onSelect} />
      ))}
      {Array.from({ length: skeletonCount }, (_, index) => (
        <ShowCardSkeleton key={`skeleton-${index}`} />
      ))}
    </div>
  )
}
