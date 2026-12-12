# Notes

## Feature 1

### Prompt

Створи сторінку-каталог з картками серіалів (постер, назва, рейтинг, рік прем'єри та жанри) у сучасному стилі (Header із назвою каталогу, компактний Hero-блок, адаптивна сітка карток, пагінація або підвантаження наступної сторінки та лаконічний Footer; пошук і деталі картки не додавай, це наступні фічі).
Дані бери з TVmaze API.
Документація API: https://www.tvmaze.com/api.
Стек: Vite + React + TypeScript і Tailwind CSS.
Готово, коли на сторінці відображаються картки серіалів із постером, назвою, рейтингом, роком виходу та жанрами, під час завантаження видно індикатор, а при помилці запиту з'являється повідомлення про помилку, і це перевірено в браузері та через збірку/перевірки коду.
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло, а також задай максимум уточнюючих питань щодо дизайну, кольорів, макета, карточок, Header, Hero, пагінації та Footer, щоб нічого не вирішувати без мене.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 1» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

Перша хвиля змін:

1. Назва каталогу: скрізь «PrimeSerials» замість «PrimeSeries» (`<title>`, Header, Footer, тести, документація).
2. Логіка «Show more»:
   - крок показу — 20 карток; сторінка TVmaze (`/shows?page=N`) містить до 250 шоу;
   - повторні кліки під час запиту ігноруються (захист від дублювання запитів);
   - якщо в буфері вистачає карток на наступну пачку, збільшується лише `visibleCount`, без мережевого запиту;
   - якщо не вистачає — запит наступної сторінки API, кнопка `disabled` зі спінером, показані картки не ховаються;
   - під час об'єднання шоу — дедуплікація за `show.id`;
   - після 404 (`isLastPage`) і показу всіх карток кнопка замінюється текстом «You've reached the end.».
3. Помилка і «Try again»:
   - при помилці (першій або під час «Show more») не змінювати й не скидати вже завантажені шоу, `visibleCount` і `nextApiPage`; показані картки лишаються;
   - alert «Could not load shows» + причина + кнопка «Try again», яка повторює саме невдалий запит.
4. Уточнення плану:
   - шлях API-модуля: `src/api/tvmaze.ts`;
   - явно зафіксувати заглушки для відсутніх даних (постер → градієнтна плитка з іконкою TV, рейтинг → «N/A», дата прем'єри → «TBA», жанри → без рядка чипів) і skeleton-завантаження (20 карток при першому завантаженні);
   - у браузерній перевірці помилки не прокликувати 250 карток, а імітувати помилку запиту сторінки API через мок/підміну `window.fetch`, перевірити alert і «Try again», потім відновити `fetch` і перевірити успішне завантаження.
5. Звіт: після реалізації коротко описати, що змінено в коді й тестах і як це перевірено (команди, тести, браузер, консоль).

Друга хвиля змін:

1. React StrictMode і AbortController:
   - скасований перший запит не повинен лишати `inFlight.current = true` і блокувати повторний запуск `useEffect`;
   - гарантовано скидати `inFlight` у `finally`, зокрема в гілці скасування;
   - використовувати токен / покоління запиту, щоб відповідь застарілого чи скасованого запиту не змінювала стан нового;
   - `AbortError` не показувати користувачу як помилку.
2. «Try again»:
   - під час повторного запиту кнопка «Try again» заблокована, паралельні запити не допускаються через `inFlight`;
   - уже завантажені картки зберігаються, повторюється саме невдалий запит.
3. Зображення: якщо URL постера відсутній АБО завантаження зображення завершилося помилкою (`onError`), показувати градієнтну заглушку з іконкою TV.
4. HTTP 429: обробляти як звичайну помилку API (`ApiError("HTTP 429")`), а не як кінець каталогу; без автоматичних повторних запитів у циклі.
5. Додаткові тести: перше завантаження під `React.StrictMode` і скасування першого запиту; повторні / паралельні натискання «Try again»; обробка HTTP 429; помилка завантаження зображення (перемикання на заглушку); відсутність дублювання карток під час об'єднання сторінок.

### Plan

#### Feature 1: PrimeSerials — TV show catalog page

##### Context
The project is a clean Vite 8 + React 19 + TypeScript + Tailwind 4 starter (`src/App.tsx` has only a heading).
Goal: a catalog page with show cards (poster, name, rating, premiere year, genres) from the TVmaze API.
Layout: Header, compact Hero, responsive card grid, "Show more" button, Footer.
Out of scope: search and card details (later features).

##### Facts about the API (from https://www.tvmaze.com/api)
- `GET https://api.tvmaze.com/shows?page=N`, N from 0. Up to 250 shows per page, ordered by ID. No total count.
- Past the last page the API returns HTTP 404 → this means "no more shows".
- CORS is enabled, no key. Rate limit: at least 20 calls / 10 s per IP; HTTP 429 when exceeded.
- `image` can be null. `rating.average`, `premiered` (`YYYY-MM-DD`) and empty `genres` are treated as possibly missing.
- License CC BY-SA: credit TVmaze with a link.

##### Design decisions
- Catalog name everywhere: "PrimeSerials" (`<title>PrimeSerials</title>`, Header, Footer, tests, docs).
- UI language: English. `<html lang="en">`.
- Theme: light, "cold morning and dawn". Soft gradient of icy blue-gray (slate/sky 50–100) with a faint warm dawn tint (rose/amber 50) near the top. Dark, high-contrast text (slate-900/600).
- Accent: teal (teal-500/600; text links teal-700 for contrast).
- Font: Tailwind default system sans stack.
- Header: sticky, translucent white with backdrop blur, thin bottom border. Left: small teal TV icon (inline SVG) + "PrimeSerials". Nothing on the right.
- Hero: compact. Headline "Discover TV shows". Subtitle: "Browse thousands of series with ratings, genres and premiere years. Data by TVmaze."
- Grid: 2 cols (mobile) → 3 (sm) → 4 (md) → 5 (lg+).
- Card: poster 2:3 on top (`image.medium`, `loading="lazy"`), info panel below: name (max 2 lines), premiere year, genre chips (max 3, then "+N").
  Rating: star badge in the poster's top-right corner ("★ 8.5").
  Hover: card lifts slightly, softer shadow, poster zooms a bit. Not clickable.
- Order: as the API returns it (by TVmaze ID).
- Footer: one line "© 2026 PrimeSerials · Data from TVmaze (CC BY-SA)", links to https://www.tvmaze.com and https://creativecommons.org/licenses/by-sa/4.0/. Year from `new Date().getFullYear()`.

###### Missing data placeholders
- No poster → gradient tile with a TV icon.
- No rating → badge "N/A".
- No premiere date → "TBA".
- No genres → no chips row.

###### Loading
- First load: 20 pulsing skeleton cards in the grid.
- "Show more" with a network request: button is `disabled` and shows a spinner inside; shown cards stay visible.

###### "Show more" logic
- Step: 20 cards. One TVmaze page holds up to 250 shows.
- If a request is already running, extra clicks are ignored (in-flight guard with a ref, not only the `disabled` attribute), so no duplicate requests.
- If the loaded buffer has enough cards for the next batch (up to 20), only `visibleCount` grows; no network request.
- If it does not: request the next API page, disable the button, show the spinner; already shown cards stay.
- Merge new shows into the buffer with de-duplication by `show.id`, so cards never repeat.
- When the API has returned 404 (`isLastPage`) and all loaded cards are shown, the button is replaced by the text "You've reached the end."

###### Error and "Try again"
- On a failed request (first load or "Show more"), the loaded `shows`, `visibleCount` and `nextApiPage` are not changed or reset. Shown cards stay on screen.
- Alert (`role="alert"`): "Could not load shows" + reason (e.g. "HTTP 503", "Network error") + "Try again" button.
- "Try again" repeats the failed request (same API page, same pending batch).
- While the retry runs, "Try again" is `disabled`; the `inFlight` guard blocks parallel requests.
- HTTP 429 is a normal API error (`ApiError("HTTP 429")`), not the end of the catalog. No automatic retries in a loop; only the user's "Try again".

###### Request lifecycle (StrictMode, abort, stale responses)
- `inFlight.current` is reset in `finally` on every path: success, error and abort. An aborted first request in StrictMode never blocks the second effect run.
- Each request gets a token (generation counter in a ref). A response or error from an old or aborted request does not change state when its token is not the current one.
- Effect cleanup aborts the request and bumps the generation.
- `AbortError` is never shown to the user as an error.

###### Poster images
- The gradient placeholder with the TV icon is shown when the poster URL is missing OR the image fails to load (`onError` sets a local `failed` state).

##### Implementation
First step: add section "## Feature 1" to `NOTES.md` with "### Prompt" (your prompt, unchanged), "### Plan changes" (your requested changes, in Ukrainian), "### Plan" (this approved plan, headings shifted three levels down).

New files:
- `src/api/tvmaze.ts`
  - Types `TvmazeShow` (only the fields we use) and `Show` `{ id, name, posterUrl: string | null, rating: number | null, year: number | null, genres: string[] }`.
  - `toShow(raw)`: maps a raw show; year = first 4 chars of `premiered`, else null.
  - `fetchShowsPage(page, signal)`: returns `{ shows: Show[], isLastPage: boolean }`. 404 → `{ shows: [], isLastPage: true }`. Other non-OK → throws `ApiError("HTTP <status>")`. Network failure → `ApiError("Network error")`. Abort is passed through, not shown as an error.
- `src/hooks/useShowCatalog.ts`
  - State: `shows` (buffer), `visibleCount`, `nextApiPage`, `reachedEnd`, `isLoading`, `error`. Ref `inFlight` for the click guard.
  - Pure helper `mergeUnique(existing, incoming)` for de-duplication by id (exported, unit-tested).
  - One `loadNextPage()` path is used by the first load, "Show more" and "Try again". On success it merges shows, advances `nextApiPage`, sets `reachedEnd` on 404, and grows `visibleCount` by up to 20. On error it only sets `error`.
  - First load runs in an effect with `AbortController` (safe under StrictMode double run).
  - Returns `{ visibleShows, isInitialLoading, isLoadingMore, error, hasMore, showMore, retry }`.
- `src/components/`: `Header.tsx`, `Hero.tsx`, `ShowGrid.tsx`, `ShowCard.tsx`, `ShowCardSkeleton.tsx`, `LoadMoreButton.tsx`, `ErrorMessage.tsx`, `Footer.tsx`, `icons.tsx` (TV, star, spinner SVG).

Changed files:
- `src/App.tsx`: page layout (Header; main with Hero, grid, error alert, button/end text; Footer), uses `useShowCatalog`.
- `src/index.css`: keep `@import "tailwindcss";`, add body background gradient and text color.
- `index.html`: title → "PrimeSerials".

##### Tests (new dev dependencies, approved)
- Install: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`. Check that the versions support Vite 8 before install.
- `vite.config.ts`: add `test: { environment: 'jsdom', setupFiles: './src/test/setup.ts' }`. Script `"test": "vitest run"`. Add vitest types to tsconfig if needed.
- `src/api/tvmaze.test.ts`: mapping (full data; null image/rating/premiered; empty genres); 404 → last page; 500 → `ApiError("HTTP 500")`.
- `src/hooks/useShowCatalog.test.ts`: `mergeUnique` drops duplicate ids.
- `src/App.test.tsx` (mocked `fetch`):
  - 20 skeletons while the first page loads; then 20 cards with name, year, rating, genres; placeholders for missing data.
  - "Show more" from the buffer adds 20 cards without a new fetch.
  - "Show more" with an exhausted buffer fetches the next page; button disabled with spinner; double click → one fetch.
  - Duplicate ids across pages → no repeated cards.
  - Error on first load and on "Show more": alert shown, existing cards stay; "Try again" requests the same page and recovers.
  - Repeated / parallel "Try again" clicks → button disabled, only one fetch.
  - HTTP 429 → alert with "HTTP 429", button not replaced by the end text, no automatic refetch.
  - First load under `React.StrictMode`: the first request is aborted, the second completes; cards render, no error alert, no stuck loading.
  - Stale response: a response from an aborted request does not change state.
  - Poster `error` event → placeholder with TV icon.
  - Pages with overlapping ids → no duplicate cards.
  - 404 → "You've reached the end."

##### Verification
1. `npm test`, `npm run build` (tsc + vite), `npm run lint` (oxlint) — all must pass.
2. Browser (Claude in Chrome, dev server at http://localhost:5173):
   - Desktop width screenshot: Header "PrimeSerials", Hero, 5-column grid, cards with poster, name, rating, year, genres; Footer.
   - Narrow window (~400 px): 2 columns.
   - Click "Show more" → 40 cards.
   - Error simulation without clicking through 250 cards: replace `window.fetch` via JS with a mock for `api.tvmaze.com` that fails (e.g. HTTP 503), then mount a fresh `App` into the page (dynamic import of `/src/App.tsx` and the same `react-dom/client` module Vite already serves) so its page request goes through the mock. Check the alert. Also mock a small successful first page so the next "Show more" needs a new API request, make that request fail, and check that cards stay and the alert appears. Then restore the real `fetch`, click "Try again", check that cards load.
   - Loading: delay the mocked `fetch` to see skeletons and the button spinner.
   - Read console messages; list all errors and warnings.
3. Report: what changed in code and tests, how it was checked (commands, tests, browser, console), what I saw, what I did not check (e.g. real 429, real slow network, other browsers).
4. No commit unless you ask.

### Code review

Перший запуск `/code-review` (незакомічені зміни Feature 1):

1. `package.json:27`: `npm test` падає на Node 23.1.0. jsdom 31 вимагає Node `^22.22.2 || ^24.15.0 || >=26`, тому кожен воркер vitest падає з `TypeError: Cannot read properties of undefined (reading 'bind')` в `undici/lib/interceptor/decompress.js:78`.
   Рішення: додати `.node-version` (`24`) і `"engines": { "node": ">=24.15" }` у `package.json`. Глобальний `fnm default 24` користувач виставляє сам.
2. `src/App.tsx:33`: якщо перша сторінка API відповідає 200, але не додає нових шоу, сторінка лишається порожньою: немає карток, кнопки, помилки й тексту про кінець.
   Рішення: змінити умову кнопки «Show more» на `error === null && hasMore && !isInitialLoading` і додати тест на порожню першу сторінку з подальшим кліком «Show more».

Другий запуск `/code-review` (з текстом запиту на виправлення; рев'ю відпрацювало до внесення правок):

1. `src/App.tsx:34`: запитаної правки умови кнопки ще немає. Збігається з пунктом 2 першого запуску. Виправлено за рішенням вище.
2. `src/App.tsx:12` / `src/hooks/useShowCatalog.ts:128`: з новою умовою клік «Show more» після порожньої першої сторінки ховає кнопку й показує 20 скелетонів замість заблокованої кнопки зі спінером, бо `isInitialLoading` = `isLoading && shows.length === 0`.
   Окремого рішення користувача не було. Виправив у межах запитаної правки: `isInitialLoading` тепер стосується лише запиту сторінки 0, а `isLoadingMore` = `isLoading && !isInitialLoading`. Повідомив про це як про своє рішення у звіті.
3. `package.json:4`: немає `engines` і `.node-version`. Збігається з пунктом 1 першого запуску. Виправлено за рішенням вище.
4. `src/App.test.tsx:87`: немає регресійного тесту на порожню першу сторінку. Тест додано. Без виправлення він падав, з виправленням проходить.

### After review

1. Пояснити, що виправити, а що лишити в `src/test/fetchMock.ts`: слухач `abort` не знімається після `respond`/`fail`, а `fakeResponse` повертає лише `{ ok, status, json }`. Показати актуальний diff і перевірити, чи немає зайвих змін поза звітом.
2. Окремих тестів на `fetchMock.ts` не додавати.
3. Виправити обидві знахідки `/code-review`: додати `.node-version` і `engines`; виправити умову кнопки «Show more» і додати тест на порожню першу сторінку. Показати оновлений diff.
4. Пояснити, чи правка усуває причину, чи лише ховає симптом.
5. Не робити дозавантаження до 20 карток за один клік з лімітом 3 сторінки.

### Browser check

- Відкрив http://localhost:5173/ (dev-сервер на Node 24): Header «PrimeSerials», Hero, сітка з 5 колонок, 20 карток із постером, назвою, рейтингом, роком і жанрами; заголовок вкладки «PrimeSerials».
- Натиснув «Show more» (клік через JS): карток стало 40 замість 20.
- Прочитав консоль після завантаження: лише `[vite] connecting...` і `[vite] connected.`, помилок немає.
- Відкрив `/favicon.svg` напряму: знімок екрана не вдався (тайм-аут інʼєкції скрипта).
- Вставив `/favicon.svg` як зображення на сторінку: бірюзовий квадрат із білою іконкою TV.
- Змінив розмір вікна на 420 px: вікно не звузилося, ширина лишилася 1920 px.
- Відкрив сторінку в iframe шириною 400 px: 2 колонки, 20 карток.
- Підмінив `fetch` (503) і перемонтував App: спершу 20 скелетонів і «Loading shows…», потім alert «Could not load shows · Reason: HTTP 503 · Try again», 0 карток.
- Переключив мок на реальний API із затримкою і тричі натиснув «Try again» (через JS): кнопка заблокована зі спінером, alert лишився, пішов один запит `page=0`, потім 20 реальних карток, alert зник.
- Перемонтував App з мок-сторінкою з 25 шоу без постерів: 20 карток із заглушкою TV, «N/A», «TBA», частина без жанрів.
- Підмінив відповідь на `page=1` (503) і двічі натиснув «Show more» (через JS): кнопка заблокована, «Loading…» зі спінером, 20 карток; потім alert «HTTP 503», 20 карток лишилися, «Show more» сховано.
- Повернув реальний `fetch` і натиснув «Try again» мишею: запит `page=1`, alert зник, 40 унікальних карток.
- Перезавантажив сторінку: 20 карток, alert немає, у консолі лише повідомлення `[vite]`, помилки «Rendered more hooks» немає; у лозі Vite 0 помилок.
- Сценарій порожньої першої сторінки в браузері не перевіряв, лише тестом.

## Feature 2

### Prompt

Додай над каталогом поле пошуку за назвою серіалу.
Якщо пошук іде через API, використай наявний модуль/функцію запиту до API у проєкті.
Коли нічого не знайдено, сторінка показує повідомлення про це.
Готово, коли:
- над каталогом відображається поле пошуку;
- після введення запиту в каталозі відображаються тільки серіали, що відповідають запиту;
- при очищенні поля пошуку повертається початковий каталог із пагінацією;
- коли за запитом нічого не знайдено, замість карток відображається зрозуміле повідомлення про відсутність результатів;
- перевірити це можна за допомогою тестів та в браузері (введення реальної назви, введення неіснуючого запиту, очищення поля).
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 2» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

None

### Plan

#### Feature 2: Search by show name

##### Context
The PrimeSerials catalog (Feature 1) shows TVmaze shows page by page with "Show more".
Users cannot find a specific show by name.
Goal: a search field above the catalog. While a query is active, the grid shows only matching shows. Clearing the field returns the catalog as it was. No matches → a clear "no results" message.

##### Decisions (from your answers)
- Search via the TVmaze API: `GET https://api.tvmaze.com/search/shows?q=<query>`. It searches the whole database (fuzzy, ordered by relevance).
- Debounce 300 ms after the last keystroke. A newer query aborts the older request (AbortController).
- Clearing keeps the catalog state: the catalog hook stays mounted, so loaded cards, `visibleCount` and "Show more" stay as they were. No new request.
- A clear button (×) inside the field; Escape also clears.
- No `?q=` in the URL.

##### Facts and assumptions about the API
- From https://www.tvmaze.com/api: URL `/search/shows?q=:query`, fuzzy match (fuzziness 2), results by relevance, rate limit at least 20 calls / 10 s per IP, HTTP 429 when exceeded.
- Not stated in the docs (from my knowledge, not sure): the response is an array of `{ score, show }` and holds at most 10 results, with no pagination. I will check the real response in the browser before I write the code. If the shape differs, I stop and tell you.
- So search results have no "Show more" and no pagination.

##### UI
- Position: between the Hero and the catalog grid, full width of the content column, max width ~ `max-w-xl`.
- `<form role="search">` with `<input type="search">`, visible label "Search shows" as `sr-only` + placeholder "Search by show name…", search (magnifier) icon on the left, × button on the right (only when the field has text; `aria-label="Clear search"`). Style matches the page: white, rounded, teal focus ring. Enter does not reload the page (`preventDefault`).
- UI text language: English, as the existing UI.
- Query is trimmed. Empty or whitespace-only → catalog mode.
- Search mode (query not empty):
  - Loading (debounce running or request running): 10 skeleton cards + sr-only status "Searching…".
  - Results: the cards of the found shows, in API order, with the same `ShowCard`. "Show more" and "You've reached the end." are hidden.
  - No results: instead of cards, a message box (`role="status"`): "No shows found for “<query>”." + hint "Check the spelling or try another name."
  - Error: the existing `ErrorMessage` alert with the reason (e.g. "HTTP 503", "HTTP 429", "Network error"); "Try again" repeats the same search. No automatic retries.
  - Catalog errors are hidden in search mode and shown again after clearing.
- Catalog mode: exactly as now.

##### Implementation
First step: add section "## Feature 2" to `NOTES.md` with "### Prompt" (your prompt, unchanged), "### Plan changes" (in Ukrainian, or None), "### Plan" (this approved plan, headings three levels lower).

Changed files:
- `src/api/tvmaze.ts`: add `searchShows(query, signal): Promise<Show[]>`.
  - URL `${API_BASE_URL}/search/shows?q=${encodeURIComponent(query)}`.
  - Reuses `toShow`, `ApiError`, `isAbortError` and the same error rules as `fetchShowsPage`: network failure → `ApiError("Network error")`; non-OK (including 404 and 429) → `ApiError("HTTP <status>")`; not an array or bad JSON → `ApiError("Invalid response")`; abort passes through.
  - Maps `item.show` with `toShow`; drops repeated ids (simple `Set` filter, so the API module does not import from the hooks folder).
  - Extract the shared "fetch + check + parse JSON" part into one private helper inside `tvmaze.ts`, used by both functions, so the error rules stay in one place. `fetchShowsPage` keeps its behavior (404 → last page) and its tests must still pass.
- New `src/hooks/useShowSearch.ts`: `useShowSearch(query)`.
  - Exported `SEARCH_DEBOUNCE_MS = 300`.
  - Trimmed query empty → `{ isActive: false }`, aborts any running request.
  - Otherwise waits 300 ms, then calls `searchShows`. Effect cleanup clears the timer and aborts the request (safe under StrictMode). A response for an old query never changes state (the query is part of the stored result).
  - Returns `{ isActive, isSearching, results: Show[] | null, error: string | null, retry }`. `retry` repeats the search for the current query.
- New `src/components/SearchBar.tsx`: controlled input + × button, props `value`, `onChange`.
- New `src/components/NoResults.tsx`: the "No shows found" message.
- `src/components/icons.tsx`: add `SearchIcon` and `CloseIcon`.
- `src/App.tsx`: holds `query` state; renders `SearchBar` above the section; picks catalog mode or search mode as described in UI. `aria-busy` follows the active mode.

##### Tests
- `src/api/tvmaze.test.ts`: `searchShows` builds an encoded URL (`q=the%20office`), maps `{ score, show }` to `Show`, de-duplicates ids, empty array → `[]`, 500 → `ApiError("HTTP 500")`, 429 → `ApiError("HTTP 429")`, network error, invalid JSON shape. Existing `fetchShowsPage` tests stay unchanged and pass.
- `src/App.test.tsx` (mocked `fetch`, fake timers for the debounce):
  - The search field is shown above the catalog grid.
  - Typing "girls": no request before 300 ms; one request to `/search/shows?q=girls` after 300 ms; only the found shows are shown; "Show more" is hidden.
  - Fast typing ("g", "gi", "gir") → one request, for the last query.
  - A newer query aborts the older request; a late answer for the old query does not replace the new results.
  - Empty result → "No shows found for “zzzz”." and no cards.
  - Clearing with ×, with Escape, and by deleting the text → the catalog returns with the same cards (e.g. 40 after one "Show more") and "Show more"; no new catalog request.
  - Whitespace-only query → catalog mode, no search request.
  - Search error (503) → alert with "HTTP 503"; "Try again" repeats the same search and shows results.
  - Search under `React.StrictMode` → results render, no stuck loading.

##### Verification
1. `npm test`, `npm run build`, `npm run lint` — all must pass. I run them on Node 24 (as in Feature 1).
2. Browser (Claude in Chrome, dev server at http://localhost:5173, started by me on Node 24; I stop it at the end):
   - First, read one real response of `/search/shows?q=girls` to confirm the shape and the result count.
   - Search field is visible above the grid (screenshot).
   - Real name ("Breaking Bad" and "girls"): only matching cards; "Show more" hidden.
   - Non-existing query ("qwzxqwzx"): "No shows found" message, no cards.
   - Clear the field (× button, then typing + deleting): the catalog returns with the same cards and "Show more" works.
   - Load 40 cards, search, clear → still 40 cards.
   - Error: mock `window.fetch` for `/search/` with 503 → alert; restore → "Try again" works.
   - Read console messages; list all errors and warnings.
3. Report: result, checks and results, what I saw in the browser, what I did not check (e.g. real 429, slow network, other browsers, screen readers).
4. No commit unless you ask.

### Code review

Один запуск `/code-review` (незакомічені зміни Feature 2 разом зі змінами інтерфейсу):

1. `src/hooks/useShowSearch.ts:49`: якщо очистити поле і знову ввести той самий запит, одразу показується старий результат або стара помилка як остаточні, хоча новий запит уже йде. Причина: результат зіставлявся лише за текстом запиту і номером спроби.
   Рішення користувача: виправити й додати тест. Виправлено: при зміні запиту збережений результат скидається під час рендеру. Тест: помилка → очищення → той самий запит → немає alert, є 10 skeleton-карток і «Searching…».
2. `src/components/Hero.tsx:41`: на сенсорних пристроях показ постерів у Hero може зупинитися назавжди, бо дотик викликає `mouseenter` (пауза), а `mouseleave` часто не приходить.
   Рішення користувача: виправити й додати тест. Виправлено: `onPointerEnter`/`onPointerLeave`, пауза лише при `pointerType === 'mouse'`. Новий тест на дотик; наявний тест паузи переписано на pointer-події з `pointerType: 'mouse'`.

### After review

1. Оновити інтерфейс після перегляду сторінки:
   - поле пошуку по центру (`mx-auto w-full max-w-2xl`);
   - виразніший, насиченіший фон сторінки, шапки й Hero (бірюзово-смарагдовий градієнт із синіми або теплими переливами) з добрим контрастом тексту й карток;
   - Hero у стилі сучасних відеосервісів (наприклад, Apple TV+) з плавною зміною постерів популярних серіалів, з уже завантажених шоу, без зайвих запитів до API і без поломки тестів;
   - акуратна стилізована заглушка з градієнтом або іконкою для карток без постера;
   - після змін прогнати `npm test`, `npm run build`, `npm run lint` на Node 24, перевірити вигляд у браузері й показати diff.
2. Виправити обидві знахідки `/code-review` і додати тести.

### Browser check

- Спроба запустити dev-сервер не вдалася: Vite знайшов інший свій процес для проєкту (PID 11920). Перевіряв на ньому: http://localhost:5173/ClaudeHomeWork/.
- Відкрив сторінку: над сіткою карток є поле пошуку «Search by show name…».
- Клікнув у поле і ввів «Breaking Bad»: 8 карток, перша «Breaking Bad», решта зі схожими назвами; «Show more» немає.
- Виділив текст (Ctrl+A) і ввів «qwzxqwzx»: повідомлення «No shows found for “qwzxqwzx”.», карток немає; пішов 1 запит `search/shows?q=qwzxqwzx`.
- Натиснув кнопку ×: поле порожнє, фокус у полі, 20 карток і «Show more».
- Натиснув «Show more»: 40 карток.
- Ввів «girls»: 10 карток (Girls, GIRLS, Shining Girls, Gilmore Girls…).
- Стер текст (Ctrl+A, Backspace): 40 карток і «Show more»; запиту до каталогу не було, лише `search/shows?q=girls`.
- Ввів «lost» і натиснув Escape: поле порожнє, 40 карток.
- Підмінив `fetch` (503 для `/search/`) і ввів «friends»: alert «Could not load shows · Reason: HTTP 503 · Try again», 0 карток.
- Повернув справжній `fetch` і натиснув «Try again»: 10 результатів (Friends…), alert зник.
- Прочитав консоль: лише `[vite] connecting...` і `[vite] connected.`, помилок немає.
- Після змін інтерфейсу відкрив сторінку: темна вітрина Hero («Featured now», «Discover TV shows», Person of Interest ★ 8.8, 2011, 5 точок, постер справа), поле пошуку по центру, бірюзово-блакитний фон.
- Ліва частина Hero була майже чорна; після зміни класів (оновлення через HMR) фон став світлішим, видно розмитий постер Supernatural.
- Почекав 7 с: постер змінився з Supernatural на Homeland; запитів до `api.tvmaze.com` не було.
- Підмінив відповідь пошуку (шоу з `image: null` і шоу з битим посиланням на постер) і ввів «placeholder»: обидві картки з градієнтною заглушкою, іконкою TV і написом «NO POSTER».
- Натиснув Escape і відкрив сторінку в iframe шириною 400 px: 2 колонки, постера справа в Hero немає, поле пошуку 347 px завширшки.
- Прочитав консоль: лише повідомлення `[vite]` (connecting, connected, hot updated), помилок немає.
- Після виправлень рев'ю відкрив сторінку, підмінив `fetch` (503 для пошуку) і ввів «lost»: alert «HTTP 503».
- Натиснув Escape і знову ввів «lost» (справжній `fetch` із затримкою 1,5 с): alert немає, 10 skeleton-карток, «Searching…».
- Почекав 3 с: перша картка «Lost», skeleton-карток немає; помилок у консолі немає.
- Справжню відповідь HTTP 429, повільну мережу, режим «зменшити рух», дотик на сенсорному пристрої та інші браузери в браузері не перевіряв.

## Feature 3

### Prompt

Додай перемикач світлої і темної теми.
Вибрана тема зберігається після перезавантаження сторінки.
Готово, коли у світлій темі сторінка має світлий фон і темний текст, у темній темі — темний фон і світлий текст, вибрана тема зберігається у localStorage і залишається такою самою після перезавантаження сторінки, а перевірити це можна за допомогою тестів та в браузері (перемикання теми, перезавантаження сторінки, перевірка стану).
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 3» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

None

### Plan

#### Feature 3: Light / dark theme toggle

##### Context
PrimeSerials has only a light theme (teal-emerald gradient, dark text).
Goal: a toggle in the Header switches between light and dark themes.
The choice is saved in `localStorage` and is the same after a page reload.
Light theme: light background, dark text. Dark theme: dark background, light text.

##### Decisions (from your answers)
- First visit (nothing saved): follow the OS setting (`prefers-color-scheme: dark`). After a click, the saved choice wins.
- Toggle: round icon button at the right of the sticky Header. Moon icon in light theme, sun icon in dark theme.
  `aria-label` "Switch to dark theme" / "Switch to light theme", `aria-pressed` = dark is on.
- Dark palette: background slate-950 with faint teal/sky glows (dark version of the current gradient). Cards slate-900, text slate-100 / slate-400, teal accent stays.

##### Mechanism
- Tailwind 4 class-based dark variant: in `src/index.css` add `@custom-variant dark (&:where(.dark, .dark *));`.
- The theme is the `dark` class on `<html>` plus `style.colorScheme` (`light` / `dark`), so native controls (scrollbar, search input) match.
- localStorage key: `theme`, values `"light"` / `"dark"`. Any other value is ignored (falls back to OS setting).
- No flash of the wrong theme on reload: a small inline script in `<head>` of `index.html` reads `localStorage.theme` (in `try/catch`) and `matchMedia`, and sets the class before the first paint.
- If `localStorage` throws (private mode, blocked storage), the toggle still works for the session; no crash.

##### Implementation
First step: add section "## Feature 3" to `NOTES.md` with "### Prompt" (your prompt, unchanged), "### Plan changes" (in Ukrainian, or "None"), "### Plan" (this approved plan, headings three levels lower).

New files:
- `src/theme.ts`
  - `type Theme = 'light' | 'dark'`, `THEME_STORAGE_KEY = 'theme'`.
  - `readStoredTheme(): Theme | null` (try/catch, validates the value).
  - `getInitialTheme(): Theme` — stored value, else `matchMedia('(prefers-color-scheme: dark)')`, else `'light'`.
  - `applyTheme(theme)` — toggles `dark` class on `document.documentElement`, sets `colorScheme`.
  - `saveTheme(theme)` — `localStorage.setItem` in try/catch.
- `src/hooks/useTheme.ts` — `useState(getInitialTheme)`, effect calls `applyTheme`, `toggleTheme()` flips the state and calls `saveTheme`. Returns `{ theme, toggleTheme }`.
- `src/components/ThemeToggle.tsx` — the icon button described above.
- `src/theme.test.ts`, `src/hooks/useTheme.test.ts` (or tests in `App.test.tsx`, see Tests).

Changed files:
- `src/components/icons.tsx` — add `SunIcon`, `MoonIcon` (inline SVG, same style as existing icons).
- `src/components/Header.tsx` — `justify-between`, render `<ThemeToggle />` on the right; dark classes for the bar.
- `index.html` — inline theme script in `<head>`.
- `src/index.css` — `@custom-variant dark`; `html.dark body` with `bg-slate-950 text-slate-100` and a dark gradient (slate-950 base, teal-900/sky-900 glows).
- Dark classes (`dark:`) in all components with light colors, same pattern everywhere:
  `bg-white/xx` → `dark:bg-slate-900/xx`, `text-slate-900` → `dark:text-slate-100`, `text-slate-500/600` → `dark:text-slate-400`, `ring/border-slate-200` → `dark:ring/border-slate-700/800`, teal chips `bg-teal-50 text-teal-800` → `dark:bg-teal-950 dark:text-teal-200`, links `text-teal-700` → `dark:text-teal-300`.
  Files: `ShowCard.tsx`, `ShowCardSkeleton.tsx`, `SearchBar.tsx`, `LoadMoreButton.tsx`, `ErrorMessage.tsx`, `NoResults.tsx`, `Footer.tsx`, `App.tsx` (end text). `Hero.tsx` is already dark; only check it, change only if contrast is poor.
- `src/test/setup.ts` — clear `localStorage` and remove the `dark` class from `<html>` after each test; a default `matchMedia` stub (jsdom has none) returning `matches: false`.

##### Tests
- `src/theme.test.ts`:
  - no stored value + OS light → `light`; no stored value + OS dark → `dark`;
  - stored `dark` wins over OS light, stored `light` wins over OS dark;
  - invalid stored value → OS setting;
  - `localStorage.getItem` / `setItem` throws → no exception, falls back to OS setting.
- `src/App.test.tsx` (new `describe('App theme')`):
  - initial render in light: `<html>` has no `dark` class, button "Switch to dark theme", `aria-pressed="false"`;
  - click → `<html>` has `dark` class, `localStorage.theme === 'dark'`, button "Switch to light theme";
  - click again → no `dark` class, `localStorage.theme === 'light'`;
  - "reload": unmount, render `<App />` again with `localStorage.theme = 'dark'` → `<html>` has `dark` class from the first render.
- jsdom does not compute Tailwind styles, so "light background / dark text" is checked in the browser, not in tests.

##### Verification
1. `npm test`, `npm run build`, `npm run lint` — all must pass.
2. Browser (Claude in Chrome, dev server http://localhost:5173/ClaudeHomeWork/):
   - Clear `localStorage.theme`, reload: theme follows the OS setting; record which one.
   - Screenshot in light theme; read `getComputedStyle(document.body)` `background-color` / `background-image` and `color`: light background, dark text.
   - Click the toggle: screenshot in dark theme; computed styles show dark background, light text; `localStorage.theme === 'dark'`; check cards, search field, error/end text, Footer are readable.
   - Reload: still dark, no light flash visible on screenshot; `<html class="dark">`.
   - Click again, reload: light, `localStorage.theme === 'light'`.
   - Keyboard: Tab to the toggle, Enter switches the theme, focus ring visible.
   - Read console messages; list all errors and warnings.
3. Report what was checked, what was seen, and what was not checked (e.g. other browsers, real OS theme change while the page is open).
4. After implementation, add "### Browser check" to the Feature 3 section in `NOTES.md` (same style as Feature 1/2). No commit until you ask.

### Code review

Один запуск `/code-review` (незакомічені зміни Feature 3): проблем не знайдено.

### After review

None

### Browser check

- Спроба запустити dev-сервер не вдалася: Vite знайшов інший свій процес для проєкту (PID 11920). Перевіряв на ньому: http://localhost:5173/ClaudeHomeWork/.
- Видалив `localStorage.theme` і перезавантажив сторінку: ОС не просить темну тему (`prefers-color-scheme: dark` = false), тема світла, `<html>` без класу `dark`, `color-scheme: light`.
- Світла тема: фон `body` `oklch(0.984 0.014 180.72)` із бірюзовим градієнтом (світлий), текст `oklch(0.208 0.042 265.755)` (темний); кнопка-місяць праворуч у Header, «Switch to dark theme», `aria-pressed="false"`.
- Клікнув перемикач мишею: фон `oklch(0.129 0.042 264.695)` (темний, slate-950 із бірюзовими відблисками), текст `oklch(0.968 0.007 247.896)` (світлий); `localStorage.theme = "dark"`, `<html class="dark">`, кнопка-сонце, `aria-pressed="true"`.
- Темна тема: картки темні (slate-900/85), назви світлі, рік і Footer сірі (slate-400), чипи жанрів читаються, поле пошуку темне зі світлим текстом, кнопка «Show more» бірюзова.
- Перезавантажив сторінку: тема лишилася темною, `localStorage.theme = "dark"`, 20 карток.
- Перевірив HTML від сервера: скрипт теми в `<head>` стоїть перед `/src/main.tsx`. Сам момент першого кадру (чи немає спалаху світлої теми) скриншотом не зловиш, тому візуально не перевіряв.
- Перейшов клавішею Tab на перемикач: фокус на кнопці, видно бірюзове кільце фокуса. Натиснув Enter: тема світла, `localStorage.theme = "light"`.
- Перезавантажив сторінку: тема лишилася світлою, кнопка «Switch to dark theme».
- Темна тема, пошук «qwzxqwzx»: блок «No shows found…» темний, текст читається.
- Темна тема, підмінив `fetch` (503 для пошуку): alert «Could not load shows · Reason: HTTP 503 · Try again» темно-червоний, текст читається. Потім повернув справжній `fetch`.
- Прочитав консоль: лише `[vite] connecting...` і `[vite] connected.`, помилок і попереджень немає.
- Не перевіряв: зміну теми ОС під час відкритої сторінки (сторінка її не відстежує, тільки при першому відвідуванні), заблокований `localStorage` у браузері (лише тестом), інші браузери, мобільну ширину в темній темі.

## Feature 4

### Prompt

Додай модальне вікно з детальними даними серіалу при кліку на картку в каталозі або в результатах пошуку.
У модальному вікні показуй докладніші дані про серіал з наявних даних TVmaze та/або запиту деталей серіалу через існуючий модуль API, якщо потрібні додаткові поля (наприклад: постер, назва, рейтинг, рік прем'єри, статус, мова, мережа/канал або веб-канал, жанри, тривалість/розклад і короткий опис без HTML-тегів).
У модальному вікні не повинно бути undefined, null та порожніх полів або порожніх рядків — якщо якогось поля немає або воно порожнє, просто не виводь цей рядок/блок або підстав коректну текстову заглушку, але ніколи не залишай порожніх полів, null чи undefined.
Вікно має закриватися кнопкою закриття, клавішею Esc та кліком поза вікном (по фону/оверлею).
За зразок роботи з даними TVmaze та стилем компонентів візьми src/api/tvmaze.ts, src/components/ShowCard.tsx і src/components/SearchBar.tsx.
Усі відповіді та записи в NOTES.md пиши українською мовою.
Готово, коли клік на картку відкриває модальне вікно з докладними даними серіалу, у вікні немає undefined, null та порожніх полів, воно закривається кнопкою, клавішею Esc і кліком поза ним, а робота перевірена тестами та в браузері (відкриття картки, перевірка полів і відсутності порожніх значень, закриття кнопкою, Esc і кліком поза вікном).
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 4» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.

### Plan changes

None

### Plan

#### Feature 4: Модальне вікно з деталями серіалу

##### Context
Зараз картки в каталозі та в результатах пошуку не клікабельні (так визначено в плані Feature 1).
Мета: клік на картку відкриває модальне вікно з докладними даними серіалу.
У вікні немає `undefined`, `null`, порожніх полів і порожніх рядків.
Вікно закривається кнопкою, клавішею Esc і кліком по фону (оверлею).

##### Рішення (з ваших відповідей)
- Дані: лише наявні дані. Відповіді `/shows?page=N` і `/search/shows` уже містять усі поля. Розширюємо `toShow` у `src/api/tvmaze.ts`. Вікно відкривається миттєво, без нового запиту, без стану завантаження чи помилки.
- Відсутні поля: рядок не виводиться (мова, статус, мережа/веб-канал, жанри, тривалість, розклад, офіційний сайт). Рейтинг → «N/A», рік → «TBA», постер → градієнтна заглушка з іконкою TV (як на картці). Немає опису → «No description available.».
- Додаткове поле: «Official site» (посилання `officialSite`, нова вкладка).
- Hero-блок «Featured now» вікно не відкриває. Лише картки каталогу й пошуку.
- Мова текстів UI: англійська (як увесь наявний UI).

##### Дані (`src/api/tvmaze.ts`)
- `TvmazeShow`: додати необов'язкові поля `language`, `status`, `runtime`, `averageRuntime`, `schedule { time, days }`, `network { name }`, `webChannel { name }`, `summary`, `officialSite`. Необов'язкові, бо API може їх не дати; наявні фікстури тестів не ламаються.
- `Show`: додати `language`, `status`, `channel: { kind: 'network' | 'web'; name } | null`, `runtime: number | null`, `schedule: { days: string[]; time: string | null }`, `summary: string | null`, `officialSite: string | null`.
- Нормалізація в `toShow` (усі значення або коректні, або `null` / `[]`):
  - helper `cleanText(value)`: не рядок, порожній рядок або лише пробіли → `null`, інакше `trim()`.
  - `channel`: `network.name`, інакше `webChannel.name`, інакше `null`.
  - `runtime`: `runtime`, інакше `averageRuntime`; лише додатне скінченне число.
  - `schedule.days`: лише непорожні рядки; `time`: через `cleanText`.
  - `summary` → `stripHtml(html)`: `<br>` і `</p>` → перенос рядка; `DOMParser` (`text/html`, інертний документ, скрипти не виконуються) → `textContent` (розкодовує `&amp;` тощо); прибрати зайві пробіли; порожні абзаци прибрати; порожній результат → `null`.
  - `officialSite`: лише URL зі схемою `http:` / `https:` (через `new URL` у try/catch), інакше `null`.
  - `name`: `cleanText(name) ?? 'Untitled'`, щоб заголовок ніколи не був порожнім (діє й на картці).
- Постер у вікні: той самий `posterUrl` (уже в кеші браузера).

##### Модальне вікно (`src/components/ShowDetailsModal.tsx`, новий)
- Пропси: `show: Show`, `onClose: () => void`. Рендер через `createPortal` у `document.body` (з `react-dom`, уже є в проєкті), щоб sticky Header не перекривав вікно.
- Оверлей: `fixed inset-0 z-50`, напівпрозорий темний фон із blur. Клік рівно по оверлею (`event.target === event.currentTarget`) → закрити. Клік усередині вікна не закриває.
- Панель: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` на заголовок. Стиль як у карток: `rounded-2xl`, білий / `dark:bg-slate-900`, ring, тінь. `max-h-[90svh]`, прокрутка всередині. На `sm+`: постер ліворуч (2:3), дані праворуч; на мобільному постер зверху.
- Вміст:
  - заголовок (`h2`) з назвою; під ним рейтинг (★ або «N/A») і рік («TBA»), стиль як бейдж на картці;
  - жанри — чипи як на картці (усі жанри), якщо є;
  - список `<dl>` з рядками, лише для наявних значень: Status, Language, Network / Web channel, Runtime («60 min»), Schedule («Monday, Thursday at 21:00»; лише дні → «Monday»; лише час → «21:00»), Official site (посилання, `target="_blank"`, `rel="noopener noreferrer"`);
  - опис (абзаци, `whitespace-pre-line`) або «No description available.».
- Закриття: кнопка з `CloseIcon` праворуч угорі, `aria-label="Close details"`; клавіша Esc (слухач `keydown` на `document` в effect); клік по оверлею.
- Доступність: фокус при відкритті на кнопці закриття; Tab / Shift+Tab циклічно всередині вікна; після закриття фокус повертається на кнопку картки, з якої вікно відкрили.
- Блок прокрутки сторінки: поки вікно відкрите, `document.body.style.overflow = 'hidden'`; у cleanup повернути попереднє значення.
- Чисті helper-и форматування (`formatRuntime`, `formatSchedule`) — в окремому файлі `src/components/showDetails.ts`, щоб тестувати їх окремо.

##### Інші зміни
- `src/components/ShowCard.tsx`: новий пропс `onSelect: (show: Show) => void`. Назва в `h3` стає `<button type="button" aria-haspopup="dialog">` з «розтягнутим» `after:absolute after:inset-0`, тож клік у будь-якому місці картки відкриває вікно. `article` отримує `relative`, `cursor-pointer` і видиме кільце фокуса (`has-focus-visible:` / `focus-within`).
- `src/components/ShowGrid.tsx`: прокинути `onSelect` у `ShowCard`.
- `src/App.tsx`: стан `selectedShow: Show | null`; `onSelect={setSelectedShow}` для обох `ShowGrid` (каталог і пошук); `{selectedShow && <ShowDetailsModal show={selectedShow} onClose={() => setSelectedShow(null)} />}`.

##### Тести
- `src/api/tvmaze.test.ts`:
  - оновити тести `toShow` під нові поля (вони перевіряють увесь об'єкт — це зміна поведінки, яку ви просили);
  - нові: `null` / порожні рядки / лише пробіли → `null`; `summary` з HTML (`<p><b>A</b> &amp; B</p><p></p>`) → «A & B» без тегів; `<p></p>` → `null`; `averageRuntime` як запасний варіант; `network` проти `webChannel`; `officialSite` `javascript:` / некоректний → `null`; порожні дні розкладу відкидаються; порожня назва → «Untitled».
- `src/components/showDetails.test.ts`: `formatRuntime`, `formatSchedule` (дні + час, лише дні, лише час, нічого → `null`).
- `src/App.test.tsx`, новий `describe('App show details')`:
  - клік на картку каталогу → діалог із назвою, постером, рейтингом, роком, статусом, мовою, мережею, жанрами, тривалістю, розкладом, описом без тегів, посиланням «Official site»; новий `fetch` не робиться;
  - серіал без необов'язкових даних → лише назва, «N/A», «TBA», заглушка постера, «No description available.»; рядків Status / Language / Network / Runtime / Schedule / Official site немає;
  - для обох випадків: текст діалогу не містить «undefined» і «null»; кожен `dt` / `dd` має непорожній текст;
  - кнопка закриття закриває, фокус повертається на картку;
  - Esc закриває;
  - клік по оверлею закриває; клік усередині діалогу не закриває;
  - клік на картку в результатах пошуку відкриває вікно з даними знайденого серіалу;
  - поки вікно відкрите, `body` має `overflow: hidden`; після закриття — попереднє значення.

##### Перевірка
1. `npm test`, `npm run build`, `npm run lint` — усе має пройти (Node 24 через fnm).
2. Браузер (Claude in Chrome, dev-сервер http://localhost:5173/ClaudeHomeWork/, наявний Vite, якщо вже запущений):
   - клік на картку каталогу → скриншот вікна; через JS перевірити, що текст діалогу не містить «undefined» / «null», а всі `dd` непорожні;
   - знайти серіал з неповними даними (наприклад, без мережі чи опису) і перевірити, що порожніх рядків немає;
   - закриття кнопкою, Esc, кліком по оверлею; клік усередині вікна не закриває;
   - пошук (наприклад, «girls») → клік на результат → вікно з даними; закрити;
   - темна тема: вікно читається;
   - мобільна ширина (якщо можливо змінити розмір вікна): постер зверху, прокрутка працює;
   - прочитати консоль, навести всі помилки й попередження.
3. Звіт: що перевірив, що побачив, чого не перевірив.
4. Першим кроком після затвердження: розділ «## Feature 4» у `NOTES.md` (Prompt без змін, Plan changes українською або «None», Plan із заголовками на три рівні нижче). Після реалізації — підрозділ «### Browser check» українською, як у Feature 1–3. Коміт — лише на ваш запит.

### Code review

Один запуск `/code-review` (незакомічені зміни Feature 4) знайшов три проблеми:

1. `src/components/ShowCard.tsx`: довга назва на картці може не обрізатися до двох рядків. Назва стоїть у `<button>` усередині `<h3 class="line-clamp-2">`, а для `line-clamp` кнопка з `inline-block` — це один рядок. Рішення: виправити й додати тест.
2. `src/api/tvmaze.ts`: `stripHtml` ділив текст за кожним `\n`, тому звичайний перенос рядка всередині `<p>` давав новий абзац посеред речення. Рішення: виправити й додати тест.
3. `src/components/ShowDetailsModal.tsx`: після закриття вікна фокус може не повернутися на картку, якщо картку вже прибрали з DOM. Я пояснив, що описаний у рев'ю сценарій (новий пошук, поки вікно відкрите), мабуть, не спрацює, бо поле пошуку недоступне при відкритому вікні. Рішення: виправити перевіркою `opener.isConnected`.

### After review

1. Проблема 1 (обрізання назви) — виправлено.
   - Спершу додав кнопці клас `inline`, і тест пройшов. Але в браузері кнопка все одно мала `display: inline-block`: Chrome робить прямого нащадка контейнера `line-clamp` блоком, і назва займала 4 рядки.
   - Остаточне виправлення: `line-clamp-2` перенесено з `h3` на `<span>` усередині кнопки, кнопка стала `block w-full`.
   - Тест `clamps the card title inside the button, so a long title is cut to two lines` у `src/App.test.tsx` перевіряє класи, бо jsdom не рахує розмітку.
   - У браузері: довга назва займає 2 рядки (38.5 px при висоті рядка 19.25 px), клік по картці відкриває вікно.
2. Проблема 2 (абзаци в описі) — виправлено: перед розбиттям на абзаци всі пробільні символи замінюються одним пробілом; абзаци дають лише `<br>` і закриваючі блокові теги. Тест `keeps raw line breaks inside one paragraph as spaces` у `src/api/tvmaze.test.ts` падав без виправлення.
3. Проблема 3 (повернення фокуса) — виправлено: `focus()` викликається лише якщо `opener.isConnected`. Окремого тесту немає, як ви й просили.
4. Після виправлень: `npm test` — 85 з 85, `npm run build` і `npm run lint` — без помилок, у консолі браузера лише повідомлення Vite.

### Browser check

- Dev-сервер уже працював (не я його запускав): http://localhost:5173/ClaudeHomeWork/. Завантажилося 20 карток, світла тема.
- Клікнув мишею на постер «Under the Dome» (не на назву): відкрилося модальне вікно. Постер, «Under the Dome», ★ 6.6, 2013, жанри Drama / Science-Fiction / Thriller, Status: Ended, Language: English, Network: CBS, Runtime: 60 min, Schedule: Thursday at 22:00, Official site: www.cbs.com, опис без HTML-тегів.
- Через JS перевірив текст вікна: немає «undefined», «null», HTML-тегів; порожніх `dt` / `dd` / `li` / `h2` / `p` / `a` — 0. Фокус на кнопці «Close details», `body` має `overflow: hidden`.
- Клік усередині вікна (по опису): вікно лишилося відкритим.
- Кнопка закриття: вікно закрилося, фокус повернувся на картку «Under the Dome», `overflow` знову порожній.
- «Person of Interest»: відкрив, Esc закрив вікно, фокус повернувся на картку. Відкрив знову (поля без порожніх значень), клік по фону поза вікном закрив його.
- Пошук «girls»: 10 результатів. Відкрив і закрив вікно для кожного: у жодному немає «undefined», «null», тегів чи порожніх полів. Неповні дані ховають рядки: у «Gilmore Girls» немає Official site, у «Derry Girls» і «Paper Girls» немає Schedule, у «GIRLS» замість опису «No description available.».
- «Sunshine Girls» у темній темі: заглушка постера «No poster», «N/A», «TBA», лише Status / Language / Web channel. Вікно темне, текст читається.
- Tab тричі в цьому вікні: фокус лишився на «Close details» (єдиний фокусований елемент).
- Консоль: лише `[vite] connecting...` і `[vite] connected.`, помилок і попереджень немає.
- Не перевірив: мобільну ширину (зміна розміру вікна не спрацювала, viewport лишився 1920×897), Tab між кількома елементами у браузері (лише тестом), інші браузери, екранний диктор. Наприкінці повернув світлу тему: `localStorage.theme` тепер `"light"`.
