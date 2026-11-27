# Test-suite hardening implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** make the Playwright suite fail only for real defects (no false greens, no timing flakes), and move its page knowledge into page objects, one class per shop page.

**Architecture:** first the checks that can pass wrongly or flake are fixed in place. Then `e2e/pages/` gets one page object per screen plus a `Header` component; the flows now in `e2e/helpers.ts` become page-object methods, and the specs are migrated file by file. Last, the remaining locator, sleep and duplication points.

**Tech Stack:** Playwright with TypeScript, as today.

**Spec:** the review report `C:\pocs\temp\testkampioenschap-webshop-playwright-review-2026-11-27.md` (finding ids H1 to L9 below refer to it), plus Martijn's decisions of 2026-11-27. The order is false-green and flaky checks first, then page objects per page (more important to him than helpers), then the rest. Given/When/Then comments (M10) stay out for now.

## Global Constraints

- Every `@<id>` tag in a test title stays exactly as it is; the matrices skip and count by those tags. Bug specs in `e2e/bugs/` keep proving their bug: each must still pass in its own profile and fail without its bug.
- After every task: `npm run e2e` and `npm run e2e:matrix` are green, and `npm run test:matrix` and `npm run verify-dist` still pass. Run them one at a time, each under 8 minutes in one go; rerun a timeout once and report both runs.
- Never run `npm run build`, `npm run build:build2` or `npm run sleutel`, and never touch `dist/`, `dist-build2/` or `out/`. Those hold the release (build 1 `ec46e7` is live, build 2 `9e12da` waits for the switch).
- `src/` changes are limited to adding `data-testid` attributes where a test needs a stable hook that no role or label gives. No behaviour change, no bug-flag change; `verify-dist` must stay green.
- Assertions are web-first (`expect(locator)`, or `expect.poll` for computed values). No new `waitForTimeout`, `.first()` or `.nth()`, CSS class selectors or pipe alternation in locators or matchers.
- Expected values stay independent literals (prices as `formatEuro(<cents literal>)`, Dutch copy as literals), never read from `src/` data.
- Single-line comments.

## Review Focus

1. **A check that cannot fail:** after each change, at least one changed assertion per test is shown to fail when the behaviour it guards is broken (a temporary edit, reverted). Owned by every task, recorded in its report.
2. **A page object that hides a wait:** page-object methods end on a web-first assertion of the state they promise (for example `toReview` ends with the review heading visible), never on a click. Task 3.
3. **Tags lost in migration:** the count of tests per `@<id>` tag before and after each migration task is equal (`npx playwright test --list` grepped per tag). Tasks 3 and 4.
4. **Timing under `page.clock`:** where a sleep becomes `page.clock`, the MSW handler latency still resolves (handlers use `setTimeout` in the page). Prove each converted test passes 10 times in a row (`--repeat-each 10`). Task 5.
5. **A shared state helper that drifts from the store shape:** `seedState` builds `server:state` from one place, typed with `ServerState`. Task 3.

---

### Task 1: web-first reads instead of one-shot snapshots

**Files:** `e2e/browse.spec.ts`, `e2e/details.spec.ts`, `e2e/route.spec.ts`, `e2e/nonfunctional.spec.ts`, `e2e/bugs/S2.spec.ts`, `e2e/bugs/M4.spec.ts`, `e2e/helpers.ts`

- [ ] **Step 1:** Add `expectNoSidewaysScroll(page, where?)` to `e2e/helpers.ts` with `expect.poll` (review H2), and replace every one-shot `sideways` read and its local copies with it.
- [ ] **Step 2:** Replace the one-shot `window.scrollY` reads (H3), the `.all()`, count and `boundingBox` snapshot in the touch-target test (H4), the `boundingBox` checks after `scrollTo` with `toBeInViewport()` / `not.toBeInViewport()` or `expect.poll` (H5), and the M4 focus `evaluate` with `toBeFocused()` / `not.toBeFocused()` (H10).
- [ ] **Step 3:** Prove the Review Focus 1 rule for H2, H5 and H10, one temporary break each, and record it in the report.
- [ ] **Step 4:** Run the verification commands from the Global Constraints. Expected: all green, with the same per-tag counts.
- [ ] **Step 5:** Commit: `test: read layout, scroll and focus web-first`.

### Task 2: oracles that can fail

**Files:** `e2e/basket.spec.ts`, `e2e/route.spec.ts`, `e2e/payment.spec.ts`, `e2e/network.spec.ts`, `e2e/errors.spec.ts`, `e2e/bugs/B7.spec.ts`, `e2e/bugs/S2.spec.ts`, plus the other files that use the basket-count regex.

- [ ] **Step 1:** Make these checks able to fail:
  - **H1, totals snapshot:** assert the known amounts on the review page with `toContainText(formatEuro(...))`, as the basket part already does.
  - **H6:** assert the literal total of the 3× Jas Fjord + WELKOM10 basket, computed by hand from the pricing rules (show the arithmetic in the report), on every page.
  - **H7:** take the order id from the URL or `getByText(/^KK-\d{6}$/)`, not from `.first()`.
  - **M3:** replace every `/Winkelmandje.*N/` with an exact accessible name (`toHaveAccessibleName('Winkelmandje N artikel(en)')`). Check the singular and plural copy in `src/copy.ts` first.
  - **M4:** delete the tautological network test, folding its exact-URL check into the subfolder test if that adds anything.
  - **M5:** the JSON check asserts a product list containing `jas-fjord`.
  - **M9:** assert the original body contains `"unitPrice":12900` before replacing it.
  - **L2:** use `toBeEnabled()`.
  - **L3:** use `toBeGreaterThan(360)`.
  - **L4:** remove the unused variable.
- [ ] **Step 2:** Prove the Review Focus 1 rule for M3, M9 and H6.
- [ ] **Step 3:** Run the verification commands. Expected: all green.
- [ ] **Step 4:** Commit: `test: make the totals, counts and guards able to fail`.

### Task 3: page objects

**Files:**
- Create: `e2e/pages/header.ts`, `e2e/pages/home-page.ts` (catalogue, categories, search box), `e2e/pages/search-page.ts`, `e2e/pages/detail-page.ts`, `e2e/pages/basket-page.ts`, `e2e/pages/delivery-page.ts`, `e2e/pages/review-page.ts`, `e2e/pages/payment-page.ts` (the Oefenbank), `e2e/pages/confirmation-page.ts`, `e2e/pages/orders-page.ts`
- Modify: `e2e/helpers.ts`, where only `buildId`, `seedState` (typed `ServerState`, the single place that writes `server:state`), the `__failNext` arming and `expectNoSidewaysScroll` remain. Also modify `e2e/basket.spec.ts`, `e2e/browse.spec.ts` and `e2e/details.spec.ts`.

**Interfaces:**
- Each page object is a class with `constructor(readonly page: Page)`, `goto()` where the page has its own route, readonly locators named after what the user sees (`checkout`, `quantityFor(name)`, `summary(row)`), and flow methods that end on the promised state (Review Focus 2).
- `Header`: `basketLink`, `expectCount(n: number)` (exact accessible name), `startOver()` (dialog plus click).
- `BasketPage.seed(lines, code?)` replaces `seedBasket` and keeps its wait: controller set, plus the Winkelmandje h1.
- The flows `addJasFjord`, `fillDelivery`, `toReview` and `toBank` become `DetailPage.add(size)`, `DeliveryPage.fill(details?)`, `BasketPage.checkout()` returning a `DeliveryPage`, `DeliveryPage.continue()` returning a `ReviewPage`, and `ReviewPage.pay()` returning a `PaymentPage`. Choose exact names in this spirit and list them in the report.
- `PaymentPage`: `succeed()`, `fail()`, `cancel()`, `noReply()`, and `expectNoBankButtons()` (review H9, without pipe alternation).

- [ ] **Step 1:** Record per-tag test counts: `npx playwright test --list`, plus the matrix's bug-spec runs, grepped per `@<id>`.
- [ ] **Step 2:** Write the page objects and move the flows into them.
- [ ] **Step 3:** Migrate `basket.spec.ts`, `browse.spec.ts` and `details.spec.ts` to the page objects, without changing what any test asserts.
- [ ] **Step 4:** Compare the per-tag counts with Step 1. Expected: equal. Run the verification commands. Expected: all green.
- [ ] **Step 5:** Commit: `test: add page objects and use them in the browse and basket specs`.

### Task 4: migrate the remaining specs

**Files:** `e2e/route.spec.ts`, `e2e/payment.spec.ts`, `e2e/errors.spec.ts`, `e2e/nonfunctional.spec.ts`, `e2e/network.spec.ts`, all of `e2e/bugs/*.spec.ts`

- [ ] **Step 1:** Migrate each file to the page objects from Task 3, adding page-object members only where a page lacks one. Replace the inline flows from the review's Duplication map (checkout from basket, pay at bank, start over, state mutation) with page-object or `seedState` calls.
- [ ] **Step 2:** Compare the per-tag counts. Expected: equal. Run the verification commands; every bug spec must still pass in its own profile.
- [ ] **Step 3:** Commit: `test: use the page objects in every spec`.

### Task 5: sleeps, locators and duplicates

**Files:** as each finding names. `src/` gains `data-testid` only where Step 2 needs it.

- [ ] **Step 1:** Replace the four `waitForTimeout` windows with `page.clock` (review M1). For the no-loop test, use a concrete signal or keep the window with a one-line reason. Split the busy-state test into three (M8). Prove the Review Focus 4 rule with `--repeat-each 10` per converted test.
- [ ] **Step 2:** Remove the remaining index narrowing (H8) and CSS selectors (M2: `.badge`, `.size-option`, `.card-label`, the illustration `svg`, `pre`), using roles, page-object members or new `data-testid`s.
- [ ] **Step 3:** Clean up:
  - Split the one-test-per-all-products details check per product (M6).
  - Drop the unexplained 10 s timeout (M7), or give it a reason.
  - Merge the duplicate invalid-quantity tests (M11) and the duplicate start-over tests (L7).
  - Comment the long B6 timeouts (L6).
  - Use Dutch literals instead of `copy.*` in e2e (L9).
- [ ] **Step 4:** Run the verification commands, plus `npm run verify-dist` if `src/` changed. Expected: all green, with the per-tag counts unchanged except where a merge removed a duplicate. Name each one in the report.
- [ ] **Step 5:** Commit: `test: replace sleeps, CSS selectors and duplicates`.

Out of scope (Martijn, 2026-11-27): Given/When/Then comments (M10), and CI-only config (L1, L8), because there is no CI.
