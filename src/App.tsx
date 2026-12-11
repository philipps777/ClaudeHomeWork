import { ErrorMessage } from './components/ErrorMessage'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { LoadMoreButton } from './components/LoadMoreButton'
import { ShowGrid } from './components/ShowGrid'
import { BATCH_SIZE, useShowCatalog } from './hooks/useShowCatalog'

function App() {
  const { visibleShows, isInitialLoading, isLoadingMore, isLoading, error, hasMore, showMore, retry } =
    useShowCatalog()
  const showSkeletons = isInitialLoading && error === null

  return (
    <div className="flex min-h-svh flex-col">
      <Header />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8">
        <Hero />

        <section aria-label="TV shows" aria-busy={isLoading}>
          {showSkeletons && <p className="sr-only" role="status">Loading shows…</p>}

          <ShowGrid shows={visibleShows} skeletonCount={showSkeletons ? BATCH_SIZE : 0} />

          {error !== null && (
            <div className="mt-6">
              <ErrorMessage reason={error} isRetrying={isLoading} onRetry={retry} />
            </div>
          )}

          <div className="mt-10 flex justify-center">
            {error === null && hasMore && !isInitialLoading && (
              <LoadMoreButton isLoading={isLoadingMore} onClick={showMore} />
            )}
            {!hasMore && <p className="text-sm text-slate-500">You've reached the end.</p>}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default App
