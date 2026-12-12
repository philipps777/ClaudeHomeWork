# PrimeSerials

A TV show catalog built with Vite, React, TypeScript and Tailwind CSS.
Show data comes from the [TVmaze API](https://www.tvmaze.com/api).

Live site: https://philipps777.github.io/ClaudeHomeWork/

## Features

- **Catalog.** A responsive grid of show cards with poster, name, rating,
  premiere year and genres. Cards load in batches of 20; "Show more" loads
  the next batch or the next TVmaze page (`/shows?page=N`). Skeleton cards
  show while data loads, and an error message with "Try again" shows when a
  request fails. Missing data uses placeholders (poster tile, "N/A", "TBA").
- **Search.** A search field above the catalog uses TVmaze
  `/search/shows`. It waits 300 ms after the last keystroke and aborts older
  requests. The clear button (×) or Escape restores the catalog as it was.
- **Featured shows.** The Hero block rotates the best-rated loaded shows. It
  pauses on mouse hover or focus and respects reduced motion.
- **Light and dark theme.** A toggle in the Header. The choice is saved in
  `localStorage` (key `theme`). Without a saved choice the theme follows the
  OS setting.
- **Show details.** A click on a card opens a dialog with the poster, name,
  rating, premiere year, genres, status, language, network or web channel,
  runtime, schedule, official site and summary. The dialog closes with the
  close button, Escape or a click on the backdrop.

## Tech stack

- React 19, TypeScript 7, Vite 8
- Tailwind CSS 4 (`@tailwindcss/vite`)
- Vitest 5, Testing Library, jsdom
- Oxlint

## Requirements

- Node.js 24.15 or newer (`package.json` `engines`; `.node-version` is `24`)
- npm

## Getting started

```sh
npm install
npm run dev
```

The dev server serves the app at http://localhost:5173/ClaudeHomeWork/
because of the `base` setting in `vite.config.ts`.

## Scripts

| Command           | What it does                                   |
| ----------------- | ---------------------------------------------- |
| `npm run dev`     | Start the Vite dev server                      |
| `npm run build`   | Type-check (`tsc -b`) and build into `dist/`   |
| `npm run preview` | Serve the production build locally             |
| `npm run lint`    | Run Oxlint                                     |
| `npm test`        | Run the Vitest tests once                      |

## Project structure

```
src/
  api/          TVmaze client (fetch, search, data mapping)
  components/   UI components (Header, Hero, SearchBar, ShowGrid, ShowCard,
                ShowDetailsModal, ThemeToggle, Footer, ...)
  hooks/        useShowCatalog, useShowSearch, useTheme
  test/         Test setup and fetch mock
  theme.ts      Theme storage and OS preference helpers
public/         Static files (favicon)
NOTES.md        Prompts, plans and check notes for each feature
```

## Deployment

The site deploys to GitHub Pages with the workflow
`.github/workflows/deploy.yml`.

- It runs on every push to `master` and can also be started by hand
  (`workflow_dispatch`).
- The `build` job installs dependencies with `npm ci` (Node version from
  `.node-version`), then runs `npm run lint`, `npm test` and
  `npm run build`, and uploads `dist/` as the Pages artifact.
- The `deploy` job publishes the artifact with `actions/deploy-pages`.
- Only one deployment runs at a time.

`vite.config.ts` sets `base: '/ClaudeHomeWork/'`, so the build works under
the repository path on GitHub Pages. If you rename the repository, update
`base` too.

In the repository settings, **Settings → Pages → Build and deployment →
Source** must be **GitHub Actions**.
