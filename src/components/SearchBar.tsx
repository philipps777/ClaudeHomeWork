import { useRef } from 'react'
import { CloseIcon, SearchIcon } from './icons'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  const input = useRef<HTMLInputElement>(null)

  const clear = () => {
    onChange('')
    input.current?.focus()
  }

  return (
    <form role="search" className="mx-auto mb-8 w-full max-w-2xl" onSubmit={(event) => event.preventDefault()}>
      <label htmlFor="show-search" className="sr-only">
        Search shows
      </label>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
        <input
          ref={input}
          id="show-search"
          type="search"
          autoComplete="off"
          placeholder="Search by show name…"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              onChange('')
            }
          }}
          className="w-full rounded-full border-0 bg-white/95 py-3.5 pr-12 pl-12 text-base text-slate-900 shadow-lg shadow-teal-900/10 ring-1 ring-teal-900/10 placeholder:text-slate-400 focus:ring-2 focus:ring-teal-500 focus:outline-none dark:bg-slate-900/90 dark:text-slate-100 dark:shadow-black/30 dark:ring-white/10 dark:placeholder:text-slate-500 [&::-webkit-search-cancel-button]:appearance-none"
        />
        {value !== '' && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={clear}
            className="absolute top-1/2 right-3 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-teal-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <CloseIcon className="size-4" />
          </button>
        )}
      </div>
    </form>
  )
}
