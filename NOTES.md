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
