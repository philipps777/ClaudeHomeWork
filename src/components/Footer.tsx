const CURRENT_YEAR = new Date().getFullYear()

const linkClass =
  'font-medium text-teal-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-teal-600 dark:text-teal-300 dark:focus-visible:outline-teal-400'

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200/70 bg-white/50 dark:border-slate-800 dark:bg-slate-950/50">
      <p className="mx-auto max-w-7xl px-4 py-6 text-center text-sm text-slate-600 sm:px-6 dark:text-slate-400 lg:px-8">
        © {CURRENT_YEAR} PrimeSerials · Data from{' '}
        <a href="https://www.tvmaze.com" target="_blank" rel="noreferrer" className={linkClass}>
          TVmaze
        </a>{' '}
        (
        <a
          href="https://creativecommons.org/licenses/by-sa/4.0/"
          target="_blank"
          rel="noreferrer"
          className={linkClass}
        >
          CC BY-SA
        </a>
        )
      </p>
    </footer>
  )
}
