# Koninklijke Kampert webshop, step B: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** the shop makes real `fetch` calls to `api/*` that a Mock Service Worker answers with the existing fake server, so developers can inspect and replay them in the network tab; a hard reload keeps working; reserve bug B7 (price taken from the client) exists, off by default.

**Architecture:** `src/server` stays the fake server. A new pure router `src/server/http.ts` maps an `ApiRequest` (method, path, query, body) to an `ApiResponse` (status, JSON body) and validates every body. MSW handlers in the page (`src/api/worker.ts`) and in Vitest (`test/setup-msw.ts`) wrap that router and add the simulated latency. `src/api/index.ts` keeps its exported `api` object and signatures, but each method now calls `fetch`. Screens and bug behaviour do not change, except where a task below says so.

**Tech Stack:** as step A, plus `msw` pinned to exactly `3.0.5` (released 2026-11-11, more than two weeks ago).

**Spec:** `docs/superpowers/specs/2026-11-25-webshop-design.md`, §9 and B7 in §7.2. Read the step A plan `docs/superpowers/plans/2026-11-25-webshop-step-a.md` for conventions.

## Global Constraints

- **Never run `npm run build`, `npm run sleutel` or any build without `OUT_DIR`.** `dist/`, `out/build.json` and `out/antwoordsleutel.md` hold the live release `05bb65` and its key. Every build in this plan uses `OUT_DIR` (the e2e and verify scripts already do). The step B release build is made only after Martijn says so.
- Work on branch `step-b` from `main`; commit after each task; never add a remote.
- All of step A's Global Constraints still hold (Dutch copy in `src/copy.ts`, cents, hash routing, `base: './'`, no bug text in `src/` output, single-line comments, British English docs without em-dashes, `cross-env` on Windows).
- MSW 3 was released after the planner's knowledge cutoff. Take every MSW API name from the installed package (`node_modules/msw`, its types and README) and from the Task 1 notes, never from memory of MSW 2.
- Every URL comes from one base: `apiBase = new URL('api/', document.baseURI)`. Locally that is `/api/`, and on the host it is `/webshop/api/`. The worker script URL and its scope come from the same base (`./mockServiceWorker.js`, scope `./`).
- The service worker needs https or localhost. Martijn's host is https only (Martijn, 2026-11-27), so there is no fallback for insecure contexts. A failed call is caught by the generic error handling of Task 5.
- Resource names in paths are Dutch; the spec fixes `POST …/api/bestelling`.
- New Dutch copy goes into `src/copy.ts` and the registry, and it is listed in the task report for Martijn's line-by-line read.
- MSW console output stays silent in the shop (no "[MSW] Mocking enabled" banner, no warnings for unhandled asset requests).

## HTTP contract

All bodies are JSON. A refusal is `422 {ok:false, message}`. Malformed input is `400 {ok:false, message: copy.badRequest}`. An unknown resource is `404 {ok:false, message: copy.notFound}`. A thrown error is `500 {ok:false, message: copy.serverError}`. Any other path or method under `api/` is `404` as JSON.

| `api` method | Request | Success |
|---|---|---|
| `products(category?)` | `GET api/producten?categorie=<Category>` | `200 Product[]` |
| `product(id)` | `GET api/producten/:id` | `200 Product`, `404` → client returns `null` |
| `search(term)` | `GET api/zoeken?q=<term>` | `200 Product[]` |
| `cart()` | `GET api/mandje` | `200 {lines, code?, totals, recovered}` |
| `stock(productId)` | `GET api/voorraad/:productId` | `200 Record<string, number>` |
| `add(productId, size?, qty)` | `POST api/mandje/regels {productId, size?, quantity}` | `200 {ok:true}` or `422` |
| `setQuantity(key, input)` | `PUT api/mandje/regels/:key {input}` | `200` or `422` |
| `remove(key)` | `DELETE api/mandje/regels/:key` | `204` |
| `applyCode(input)` | `PUT api/mandje/kortingscode {input}` | `200` or `422` |
| `removeCode()` | `DELETE api/mandje/kortingscode` | `204` |
| `validateDelivery(d)` | `POST api/bezorging/controle {DeliveryDetails}` | `200 {ok:true}` or `422 {ok:false, errors, message?}` |
| `startCheckout(d)` | `POST api/bestelling {delivery, lines:[{productId, size?, quantity, unitPrice}]}` | `201 {ok:true, orderId}` or `422` |
| `order(id)` | `GET api/bestellingen/:id` | `200 Order`, `404` → `null` |
| `orders()` | `GET api/bestellingen` | `200 (Order & {label})[]` |
| `pay(orderId, outcome)` | `POST api/bestellingen/:id/betaling {outcome}` | `200 {outcome, order}`, `404` → the client rejects |
| `reset()` | `POST api/reset` | `204` |

`422` bodies are returned to the caller as the existing `Result` or checkout result types, so the screens keep their current branches. `404` on `product` or `order` becomes `null`. Any other non-2xx, or a network failure, throws `ApiError` (Task 3).

## Review Focus

1. **Handcrafted or replayed requests with bad bodies.** Examples: non-JSON, a missing field, `quantity` of `"abc"`, `-5`, `2.5` or `1e9`, an unknown `productId`, an unknown `outcome`. Each gets a 400 or 422 JSON answer, and the stored state stays byte-identical. Tests in Task 2.
2. **Unknown path or method under `api/`.** Gets a JSON 404, never the host's HTML page or a hanging request. Tests in Tasks 2 and 4.
3. **Hard reload (Ctrl+Shift+R), and a first visit before the worker is active.** The shop loads its data, with at most one automatic reload and never a loop. Test in Task 4.
4. **The shop served from a subfolder `/webshop/`.** Calls go to `/webshop/api/*`. Test in Task 4.
5. **A call that fails** (500, or the network is gone). The screen shows a friendly Dutch notice, busy buttons come back, and it never sticks on "Laden...". Tests in Task 5.

---

### Task 1: MSW spike, pinned install and notes

**Files:**
- Modify: `package.json`, `package-lock.json` (`msw` exactly `3.0.5` under `dependencies`)
- Create: `public/mockServiceWorker.js` (generated by the MSW CLI)
- Create: `docs/superpowers/notes/2026-11-27-msw-spike.md`

**Interfaces:**
- Produces: the notes file, which later tasks read before they touch MSW.

- [ ] **Step 1:** On branch `step-b` (it exists), run `npm install msw@3.0.5 --save-exact`, then generate the worker script into `public/` with the CLI command from MSW's README.
- [ ] **Step 2:** Answer these questions in the notes file, one short paragraph each, citing the file in `node_modules/msw` you read:
  1. Do browser handlers run in the page's JavaScript context, so that `localStorage` is available? If not, stop and report: the store design depends on it.
  2. Which imports and calls start the browser worker, with options for the script URL, the scope, a quiet start and passing unhandled requests through without warnings?
  3. How do handler URL patterns match an absolute prefix such as `http://localhost:4173/webshop/api/*`?
  4. What is the Node setup for Vitest, and do the browser and Node handlers share one definition?
  5. What happens after a hard reload, when the page is not controlled? Does MSW detect or recover from this on its own?
  6. Are `fetch` calls that the service worker answers visible to Playwright's `page.on('request')`, and to `page.route`?
- [ ] **Step 3:** Check answers 1, 5 and 6 with a throwaway page in the scratchpad, not in `src/`. Record the observed result in the notes, next to what the docs claim.
- [ ] **Step 4:** Check `npx cross-env OUT_DIR=dist-spike npm run build:e2e`. The output dir must contain `mockServiceWorker.js` next to `index.html`.
- [ ] **Step 5:** Commit: `chore: pin msw 3.0.5 and record the spike findings`.

### Task 2: HTTP router over the fake server

**Files:**
- Create: `src/server/http.ts`
- Modify: `src/server/cart.ts` (validate the `quantity` argument of `addToCart`), `src/server/orders.ts` (`completePayment` returns `null` for an unknown id instead of throwing), `src/copy.ts` (`badRequest`, `notFound`, `serverError`)
- Test: `test/http.test.ts` (jsdom)

**Interfaces:**
- Produces: `export interface ApiRequest { method: string; path: string; query: URLSearchParams; body: unknown }`, where `path` is relative to `apiBase` with no leading slash (`'mandje/regels/jas-fjord:M'`). Produces `export interface ApiResponse { status: number; body?: unknown }`, and `export function handle(req: ApiRequest): ApiResponse`. Path parameters arrive URL-encoded and are decoded once.
- Produces: `startCheckout(d: DeliveryDetails, posted?: PostedLine[]): CheckoutResult` in `orders.ts`, with `export interface PostedLine { productId: string; size?: Size; quantity: number; unitPrice: number }` in `types.ts`. In this task `posted` is accepted and validated for shape, then ignored.

- [ ] **Step 1: Write the failing tests** in `test/http.test.ts`, one `it` per contract row (status and body shape), plus these:
  - `rejects a malformed add body with 400 and leaves state unchanged`, for each of `{}`, `{productId:'mok-kampvuur', quantity:'abc'}`, `quantity: -5`, `2.5`, `1e9`, and a body that is a string. It asserts `localStorage.getItem('server:state')` before equals after.
  - `answers 422 for an unknown product on add` (no line at price 0).
  - `answers 404 JSON for an unknown path and for a wrong method` (`GET api/onbekend`, `PATCH api/mandje`).
  - `answers 404 for paying an unknown order`, and `pays an already-paid order idempotently` (second POST returns the first outcome, and stock is not lowered twice).
  - `answers 400 for an unknown outcome value`.
  - `answers 500 JSON when the server throws`, by stubbing one server function to throw.
- [ ] **Step 2:** Run `npx vitest run test/http.test.ts`. Expected: FAIL, because `http.ts` does not exist.
- [ ] **Step 3:** Implement `handle`. Use a small route table (method + pattern → function). Checking a shape is a plain type check per field. `quantity` must be an integer from 1 to 99 for `add`. `setQuantity` keeps taking the raw `input` string, because D2 and M2 live there: do not validate `input` beyond "is a string".
- [ ] **Step 4:** Run `npx vitest run`. Expected: all pass. The existing `test/api.test.ts` still runs against the in-page path.
- [ ] **Step 5:** Run `npm run test:matrix`. Expected: exit 0, so no bug changed behaviour.
- [ ] **Step 6:** Commit: `feat: add an HTTP router over the fake server`.

### Task 3: fetch client, MSW wiring and latency in the handlers

**Files:**
- Modify: `src/api/index.ts` (every method calls `fetch`; same exported names and return types; `product` and `order` return `null` on 404)
- Create: `src/api/base.ts`, `src/api/handlers.ts`, `src/api/worker.ts`, `test/setup-msw.ts`
- Modify: `src/api/latency.ts` (used by the handlers, not the client), `src/main.tsx` (start the worker before the first render), `vitest.config.ts` (`setupFiles: ['test/setup-msw.ts']` for jsdom tests)
- Test: `test/api.test.ts` (runs unchanged, now over fetch), `test/client.test.ts`

**Interfaces:**
- Consumes: `handle`, `ApiRequest` and `ApiResponse` from Task 2.
- Produces:
  - `export const apiBase: () => URL` in `base.ts`.
  - `export class ApiError extends Error { status: number }` in `src/api/index.ts`.
  - `export function apiHandlers(base: string)` in `handlers.ts`: the MSW handler list. It reads the body (an invalid JSON body becomes `400`), calls `latency()`, or `searchDelay()` for `zoeken`, then `handle`, and answers JSON with the status. A `204` has no body.
  - `export function startWorker(): Promise<void>` in `worker.ts`.
- `pay` keeps its in-flight map in the client. `startCheckout` reads the current cart with `GET api/mandje` and posts `lines` with each line's `unitPrice` from `totals.lines`, in every build: the client side of B7 is always there, and the server decides (Task 6).

- [ ] **Step 1: Write the failing tests** in `test/client.test.ts`:
  - `throws ApiError with the status on a 500`, with a one-off MSW override.
  - `returns null for an unknown product and an unknown order`.
  - `posts unit prices with startCheckout`, capturing the request body with a one-off listener: each line has `unitPrice` equal to the cart's `totals.lines[i].unitPrice`.
- [ ] **Step 2:** Run `npx vitest run test/client.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the files above. `main.tsx` does `await startWorker()` and then renders. Latency is skipped when `import.meta.env.MODE === 'test'`, as today.
- [ ] **Step 4:** Run `npx vitest run` and `npm run test:matrix`. Expected: both exit 0, and `test/api.test.ts` passes over fetch.
- [ ] **Step 5:** Run `npm run e2e`. Expected: all pass against the MSW build. If B6 timing tests drift, measure on mains power (step A's daylog: the laptop is about 3x slower on battery) before changing anything.
- [ ] **Step 6:** Commit: `feat: route the API through fetch and Mock Service Worker`.

### Task 4: hard reload, first visit and subfolder

**Files:**
- Modify: `src/api/worker.ts` (`startWorker` detects an uncontrolled page after the worker is active and reloads once)
- Create: `scripts/serve-sub.ts` (a static server that serves an out dir under `/webshop/`, for one e2e test)
- Create: `e2e/network.spec.ts`
- Modify: `playwright.config.ts` only if the subfolder test needs its own `webServer` entry

**Interfaces:**
- The reload guard key is `sessionStorage['shop:sw-reload']`. It is set before the reload and cleared once the page is controlled. If it is already set and the page is still uncontrolled, the shop does not reload again: it renders, and the calls fail into Task 5's notice.

- [ ] **Step 1: Write the failing tests** in `e2e/network.spec.ts`:
  - `shows API calls in the network traffic`: open the catalogue, and see at least one request whose URL contains `/api/producten`.
  - `loads the catalogue after a hard reload`: use a reload that really bypasses the service worker. Task 1's notes say which one, for example a CDP `Page.reload` with `ignoreCache: true`. Assert that `navigator.serviceWorker.controller` was null right after it, in the run without recovery. Then the product list is visible within 10 s.
  - `does not reload in a loop when the worker cannot take control`: block the worker script with `page.route('**/mockServiceWorker.js', r => r.abort())` in a fresh context, and assert at most 2 navigations in 5 s.
  - `calls /webshop/api/ when served from /webshop/`, against `serve-sub.ts`.
  - `answers a JSON 404 for an unknown api path`: an in-page `fetch('api/onbekend')` gets status 404 and a JSON body.
- [ ] **Step 2:** Run with the recovery code absent, using `npx playwright test e2e/network.spec.ts`. Expected: the hard-reload test FAILS. Record the failure output in the task report; this proves the test discriminates.
- [ ] **Step 3:** Implement the recovery in `startWorker`.
- [ ] **Step 4:** Run `npx playwright test e2e/network.spec.ts`, then `npm run e2e`. Expected: all pass.
- [ ] **Step 5:** Commit: `feat: recover from a hard reload and serve from a subfolder`.

### Task 5: friendly handling of failed calls

**Files:**
- Modify: `src/basket-context.tsx`, `src/pages/Catalogue.tsx`, `ProductPage.tsx`, `SearchPage.tsx`, `Basket.tsx`, `Delivery.tsx`, `Review.tsx`, `Bank.tsx`, `Confirmation.tsx`, `Orders.tsx`, `src/copy.ts` (`apiFailed`)
- Test: `e2e/errors.spec.ts`

**Interfaces:**
- Consumes: `ApiError` from Task 3.
- Every load that can fail shows `<Notice>` with `copy.apiFailed` instead of "Laden...". Every action that can fail restores its busy state and shows the same notice. `Confirmation` loads with `api.order(id)` instead of filtering `api.orders()`, and shows the friendly not-found text for `null`.

- [ ] **Step 1: Write the failing tests** in `e2e/errors.spec.ts`. Make the next API call fail with an in-page override: use the hook Task 1's notes name, for example `worker.use` exposed on `window` only in e2e builds, or the `?fout` query read by `handlers.ts` in e2e mode. Pick one and note it in the report. Tests:
  - `shows a notice when the catalogue cannot load`.
  - `restores the Betalen button after a failed pay call`.
  - `restores In winkelmandje after a failed add`.
- [ ] **Step 2:** Run them. Expected: FAIL; today the page sticks on Laden or the busy state.
- [ ] **Step 3:** Implement. No new behaviour on success paths.
- [ ] **Step 4:** Run `npm run e2e` and `npm run e2e:matrix`. Expected: exit 0.
- [ ] **Step 5:** Commit: `feat: show a notice when a call to the shop server fails`.

### Task 6: reserve bug B7, price taken from the client

**Files:**
- Modify: `src/server/orders.ts` (`startCheckout` uses the posted `unitPrice` per matching cart line when `__BUG_B7__`)
- Modify: `bugs/registry.yaml` (B7 in Dutch: severity `hoog`, focus `Afrekenen en betalen`, repro using the network tab's edit-and-resend or an in-console `fetch`, expected, actual)
- Modify: `scripts/verify-dist.ts` (`IMPLEMENTED` gains `B7`)
- Create: `test/bugs/B7.test.ts`
- Modify: `README.md` and spec §1 and §7.2: the reserve set is 8 (B1 to B8)

**Interfaces:**
- Consumes: `PostedLine` and `startCheckout(d, posted?)` from Task 2, and the client posting prices from Task 3.
- With B7 on, the order's `totals` are computed by `priceBasket` with each cart line's price replaced by the posted `unitPrice` for the same `variantKey`. Lines are always the server's cart lines. With B7 off, `posted` is ignored. The bug is written as an ordinary-looking mistake (see step A's constraints), not as a check on one id.

- [ ] **Step 1: Write the failing test** `test/bugs/B7.test.ts`:
  - With B7 on: posting `unitPrice: 1` for a Jas Fjord M gives an order total of `1 + shipping`.
  - With B7 off (the default `none` profile, `it.skipIf(!__BUG_B7__)` and its mirror): the order total uses `12900`.
- [ ] **Step 2:** Run `npx cross-env BUGS=B7 npx vitest run test/bugs/B7.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. If `priceBasket` needs a price override, add an optional parameter rather than a second pricing function, so D1, M3 and B3 keep applying.
- [ ] **Step 4:** Run `npm run test:matrix` and `npm run verify-dist`. Expected: exit 0. The `none` bundle has no B7 remnant, and the B7 bundle contains the bug.
- [ ] **Step 5:** Commit: `feat: add reserve bug B7, price taken from the client`.

### Task 7: docs and full verification

**Files:**
- Modify: `README.md` (step B: MSW, https or localhost needed, the network tab, how to replay a request); `docs/bekende-artefacten.md` (the service worker and the `api/*` calls are part of the exercise shop; replaying or editing requests is allowed and is a finding only when the server accepts something wrong)
- Modify: `out/` nothing; `dist/` nothing

- [ ] **Step 1:** Write the README section and the known-artefact line (Dutch, flagged for Martijn).
- [ ] **Step 2:** Run, one at a time: `npm run test:matrix`, `npm run e2e`, `npm run e2e:matrix`, `npm run verify-dist`. Expected: each exits 0. Report the counts.
- [ ] **Step 3:** Check B6 on mains power in an MSW build. "tent" takes about 7 s, as in step A. Report the time and whether the laptop was on mains power.
- [ ] **Step 4:** Confirm that `out/build.json` still says `05bb65` and that `dist/` was not touched (`git status` shows nothing under ignored dirs is relevant; compare the `dist/index.html` mtime with 2026-11-26 20:24).
- [ ] **Step 5:** Commit: `docs: describe step B and its known artefacts`.

The release build of step B (`npm run build`, then `npm run sleutel`), the merge to `main` and the upload wait for Martijn.
