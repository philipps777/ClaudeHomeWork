import { useState } from 'react'
import type { Show } from './api/tvmaze'
import { ErrorMessage } from './components/ErrorMessage'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { LoadMoreButton } from './components/LoadMoreButton'
import { NoResults } from './components/NoResults'
import { SearchBar } from './components/SearchBar'
import { ShowDetailsModal } from './components/ShowDetailsModal'
import { ShowGrid } from './components/ShowGrid'
import { BATCH_SIZE, useShowCatalog } from './hooks/useShowCatalog'
import { useShowSearch } from './hooks/useShowSearch'

/** Skeleton cards while a search runs (TVmaze returns up to 10 matches). */
const SEARCH_SKELETON_COUNT = 10

function App() {
  const [query, setQuery] = useState('')
  const [selectedShow, setSelectedShow] = useState<Show | null>(null)
  const search = useShowSearch(query)
  // The catalog stays mounted during a search, so clearing the field restores it as it was.
  const { visibleShows, isInitialLoading, isLoadingMore, isLoading, error, hasMore, showMore, retry } =
    useShowCatalog()
  const showSkeletons = isInitialLoading && error === null

  return (
    <div className="flex min-h-svh flex-col">
      <Header />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8">
        <Hero shows={visibleShows.slice(0, BATCH_SIZE)} />

        <SearchBar value={query} onChange={setQuery} />

        {search.isActive ? (
          <section aria-label="Search results" aria-busy={search.isSearching}>
            {search.error !== null ? (
              <ErrorMessage reason={search.error} isRetrying={search.isSearching} onRetry={search.retry} />
            ) : search.isSearching ? (
              <>
                <p className="sr-only" role="status">Searching…</p>
                <ShowGrid shows={[]} skeletonCount={SEARCH_SKELETON_COUNT} onSelect={setSelectedShow} />
              </>
            ) : search.results !== null && search.results.length === 0 ? (
              <NoResults query={search.query} />
            ) : (
              <ShowGrid shows={search.results ?? []} skeletonCount={0} onSelect={setSelectedShow} />
            )}
          </section>
        ) : (
          <section aria-label="TV shows" aria-busy={isLoading}>
            {showSkeletons && <p className="sr-only" role="status">Loading shows…</p>}

            <ShowGrid shows={visibleShows} skeletonCount={showSkeletons ? BATCH_SIZE : 0} onSelect={setSelectedShow} />

            {error !== null && (
              <div className="mt-6">
                <ErrorMessage reason={error} isRetrying={isLoading} onRetry={retry} />
              </div>
            )}

            <div className="mt-10 flex justify-center">
              {error === null && hasMore && !isInitialLoading && (
                <LoadMoreButton isLoading={isLoadingMore} onClick={showMore} />
              )}
              {!hasMore && <p className="text-sm text-slate-600 dark:text-slate-400">You've reached the end.</p>}
            </div>
          </section>
        )}
      </main>

      <Footer />

      {selectedShow !== null && (
        <ShowDetailsModal show={selectedShow} onClose={() => setSelectedShow(null)} />
      )}
    </div>
  )
}

export default App
