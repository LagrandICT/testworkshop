# Koninklijke Kampert webshop, step A: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a static, Dutch webshop for the test championship with an in-browser fake backend, 17 switchable seeded bugs removed at build time when off, a generated answer key and a check that nothing leaks.

**Architecture:** React UI talks only to an async API layer (`src/api`), which calls a pure fake server (`src/server`) that keeps its data in `localStorage`. Each bug is a compile-time constant `__BUG_<ID>__` injected by Vite `define` from `bugs/registry.yaml` + `bugs/active.yaml`; with `false` the minifier drops the branch. Step B (Mock Service Worker) replaces only the API layer's wiring and gets its own plan.

**Tech Stack:** Vite, React 18, TypeScript, react-router-dom (`HashRouter`), Vitest, Playwright + `@axe-core/playwright`, `yaml`, `tsx` for scripts.

**Spec:** `docs/superpowers/specs/2026-11-25-webshop-design.md`. Read it first; this plan does not repeat its reasoning.

## Global Constraints

- Shop name "Koninklijke Kampert Shop", only in the shop itself (Martijn); own look, no Rotaform house style or logo.
- All shop copy Dutch and kept in one file, `src/copy.ts`, so Martijn can check it line by line; copy the spec fixes is used verbatim.
- Money is integer cents everywhere; shown as nl-NL euro (`€ 1.234,56`).
- Prices include 21% BTW. Order: subtotal → `WELKOM10` 10% (round half up) → goods total → shipping €4,95 below €50,00 goods total, else free → total → BTW = round(total × 21/121).
- Hash routing, Vite `base: './'`, `build.sourcemap: false`, `<meta name="robots" content="noindex">`, `public/robots.txt` with `Disallow: /`.
- `localStorage` keys: fake server under `server:*`, UI under `shop:*`.
- No bug id, flag name, registry text or answer-key text in `src/` output; active bugs are written as ordinary-looking mistakes (no bare telltale literal such as `67`, no readable stack trace string, no check on one product id).
- Code comments are single-line. Docs in British English, no em-dashes.
- Own repo: commit after each task; never add a remote (ask Martijn first).
- Windows with PowerShell: no inline `VAR=x cmd` in npm scripts or docs. Scripts set env via `cross-env` (dev dependency) or spawn child processes with an `env` object and no shell; commands in this plan are written as `npx cross-env BUGS=<id> ...`.
- `BUILD_ID` env var, when set, fixes the build id so two builds of the same profile are byte-identical.

## Review Focus

1. **Garbage in the quantity field** ("", "abc", "2,5", "1e2"): refused with a message; totals never show NaN. Test in Task 3.
2. **Corrupted or missing storage** (a developer edits `server:*` to junk, or storage throws): the shop starts clean with a short notice instead of a white screen. Test in Task 2.
3. **Double clicks during latency** on "In winkelmandje" and the pay button: one line increment per click on add is fine, but one payment and one order per pay action. Test in Task 5 (API guard) and Task 8 (e2e).
4. **Two tabs in one browser:** every API call reads storage fresh, so a change in tab A shows in tab B after navigation. Test in Task 2.
5. **Leaving the bank page without choosing** (back button, closed tab): no stray "Wacht op betaling" orders in Mijn bestellingen and the basket intact. Test in Task 4.

---

### Task 1: Project scaffold and bug-flag plumbing

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `index.html`, `public/robots.txt`, `src/main.tsx` (placeholder render), `src/bugs.d.ts`, `bugs/registry.yaml`, `bugs/active.yaml`, `scripts/flags.ts`, `scripts/test-matrix.ts`, `.gitignore` (`node_modules`, `dist*`, `out/`)
- Test: `scripts/flags.test.ts`

**Interfaces:**
- Produces:
  - `type BugId = 'S1'|'S2'|'M1'|'M2'|'M3'|'M4'|'D1'|'D2'|'D3'|'B1'|'B2'|'B3'|'B4'|'B5'|'B6'|'B7'|'B8'`
  - `interface BugEntry { id: BugId; set: 'start'|'reserve'; title: string; category: 'functioneel'|'niet-functioneel'; severity: 'laag'|'middel'|'hoog'; focus: string; poWish?: string; repro: string[]; expected: string; actual: string }` (no markers: verify-dist works from bundle diffs, see Task 10)
  - `loadRegistry(path?: string): BugEntry[]` (default `bugs/registry.yaml`)
  - `resolveActive(spec: string, registry: BugEntry[], activeFile?: string): BugId[]`: `'none'` → `[]`, `'start'` → ids in `bugs/active.yaml`, `'all'` → every id, `'S1,M2'` → that list; unknown id throws.
  - `defineFor(active: BugId[], registry: BugEntry[]): Record<string, string>` → `{ '__BUG_S1__': 'true'|'false', ... }` for every registry id.
  - `src/bugs.d.ts` declares `const __BUG_<ID>__: boolean` for all 17 and `const __BUILD_ID__: string`.
  - Vite build reads `process.env.BUGS ?? 'start'` and `process.env.OUT_DIR ?? 'dist'`, uses `process.env.BUILD_ID` or a random 6-hex build id, splits vendor code into its own chunk (`manualChunks`: `node_modules` to `vendor`), and writes `out/build.json` `{ buildId, active, builtAt }`.
  - Vitest reads `process.env.BUGS ?? 'none'`.
  - `npm run test:matrix` (`scripts/test-matrix.ts`, spawning `npx vitest run` without a shell): runs with `BUGS=none`; then per id with `BUGS=<id>` and `-t '^(?!.*@<id>\b)'`, so correct-behaviour tests whose name carries `@<id>` are skipped in that bug's run; then with `BUGS=start` excluding every start id's tag, so the shipped combination is tested too. Bug tests live in `test/bugs/<id>.test.ts` inside `describe.runIf(__BUG_<id>__)`.
  - Scripts: `dev`, `build`, `preview`, `test`, `test:matrix`, `e2e`, `e2e:matrix`, `sleutel`, `verify-dist`.

- [ ] **Step 1: Write the failing tests** in `scripts/flags.test.ts`: `resolveActive('none', reg)` is `[]`; `resolveActive('M2,D1', reg)` is `['M2','D1']`; `resolveActive('X9', reg)` throws; `resolveActive('start', reg, fixture)` returns the fixture's ids; `defineFor(['M2'], reg)['__BUG_M2__'] === 'true'` and `['__BUG_S1__'] === 'false'`, with 17 keys.
- [ ] **Step 2: Run** `npx vitest run scripts/flags.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `scripts/flags.ts`; fill `bugs/registry.yaml` with all 17 ids, their set and title from spec section 7 (other fields completed in the bug tasks); `bugs/active.yaml` lists the 9 start ids.
- [ ] **Step 4: Run** the test, then `npm run build`. Expected: PASS; `dist/index.html` exists, contains the robots meta, no `.map` files, and `out/build.json` lists the 9 start ids.
- [ ] **Step 5: Commit** `chore: scaffold the shop and the bug-flag build plumbing`.

### Task 2: Domain types, catalogue and storage

**Files:**
- Create: `src/server/types.ts`, `src/server/catalogue.ts`, `src/server/store.ts`, `src/server/clock.ts`, `src/money.ts`
- Test: `test/store.test.ts`, `test/catalogue.test.ts`, `test/money.test.ts`

**Interfaces:**
- Produces:
  - `type Size = 'S'|'M'|'L'|'XL'|'XXL'`; `type Category = 'Jassen'|'Truien en shirts'|'Kamperen'|'Accessoires'`
  - `interface Product { id: string; name: string; category: Category; description: string; price: number; sizes?: Size[]; image: string }` (`image` = inline SVG markup)
  - `variantKey(productId: string, size?: Size): string` → `'jas-fjord:XL'` or `'mok-kampvuur'`
  - `interface CartLine { productId: string; size?: Size; quantity: number }`
  - `interface ServerState { version: 1; cart: { lines: CartLine[]; code?: string }; stock: Record<string, number>; orders: Order[]; codeUsed: boolean }` (`Order` from Task 4, declared here)
  - `readState(): { state: ServerState; recovered: boolean }`, `writeState(s: ServerState): void`, `resetState(): void`; one key `server:state`. Invalid JSON, wrong shape or a throwing `localStorage` → fresh state and `recovered: true`.
  - `now(): number` in `clock.ts` (wraps `Date.now()`, so Playwright's clock can drive it).
  - `formatEuro(cents: number): string` → `formatEuro(123456) === '€ 1.234,56'` (normalise the non-breaking space nl-NL emits to a regular one in tests).
- Catalogue: about 20 products over the four categories. These ten are fixed (id, name, price in cents, stock); fill the rest yourself:

| id | name | category | price | stock |
|---|---|---|---|---|
| jas-fjord | Jas Fjord | Jassen | 12900 | 150 per size |
| trui-heide | Trui Heide | Truien en shirts | 5995 | 150 per size |
| shirt-duin | Shirt Duin | Truien en shirts | 2495 | 150 per size |
| muts-ijs | Muts IJs | Accessoires | 1999 | 150 |
| sokken-pad | Sokken Pad | Accessoires | 1250 | 150 |
| tent-horizon | Tent Horizon | Kamperen | 24900 | 150 |
| slaapzak-noorderlicht | Slaapzak Noorderlicht | Kamperen | 8900 | 150 |
| mok-kampvuur | Mok Kampvuur | Kamperen | 995 | 150 |
| lamp-lichtpunt | Lamp Lichtpunt | Kamperen | 3499 | 3 |
| matje-veld | Matje Veld | Kamperen | 4450 | 2 |

- [ ] **Step 1: Write the failing tests:** catalogue has 18 to 22 products, unique ids, every category present, the ten fixed rows exact; `readState()` on empty storage gives an empty cart and catalogue stock; on `server:state = '{oops'` returns `recovered: true` and a clean state; with `localStorage.getItem` throwing, the same; after `writeState` from one "tab", a second `readState()` sees it (no in-memory cache); `formatEuro` cases `0 → '€ 0,00'`, `995 → '€ 9,95'`, `123456 → '€ 1.234,56'`, `-995 → '-€ 9,95'`.
- [ ] **Step 2: Run** `npx vitest run test/store.test.ts test/catalogue.test.ts test/money.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the four modules (Vitest environment `jsdom` for storage tests).
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add catalogue, money formatting and the fake server's storage`.

### Task 3: Pricing and basket operations (correct behaviour)

**Files:**
- Create: `src/server/pricing.ts`, `src/server/cart.ts`
- Test: `test/pricing.test.ts`, `test/cart.test.ts`

**Interfaces:**
- Consumes: Task 2 types, `readState`, `writeState`, catalogue.
- Produces:
  - `interface Totals { lines: { key: string; unitPrice: number; quantity: number; lineTotal: number }[]; subtotal: number; discount: number; goodsTotal: number; shipping: number; total: number; vat: number; units: number }`
  - `priceBasket(lines: CartLine[], code: string | undefined, codeUsed: boolean): Totals` (pure; `units` = sum of quantities)
  - `type Result = { ok: true } | { ok: false; message: string }`
  - `addToCart(productId: string, size?: Size, quantity?: number): Result`, `setQuantity(key: string, input: string): Result`, `removeLine(key: string): void`, `applyCode(input: string): Result`, `removeCode(): void`
  - `SHIPPING = 495`, `FREE_SHIPPING_FROM = 5000`, `MAX_QUANTITY = 99`, `DISCOUNT_CODE = 'WELKOM10'`

- [ ] **Step 1: Write the failing pricing tests** (names in quotes; append `@<id>` where a later bug changes the outcome):
  - "1× shirt-duin": subtotal 2495, shipping 495, total 2990, vat 519.
  - "3× muts-ijs gets free shipping": subtotal 5997, shipping 0, total 5997, vat 1041.
  - "WELKOM10 on trui-heide": discount 600, goodsTotal 5395, shipping 0, total 5395, vat 936.
  - "shipping is judged after discount @M3": muts-ijs + lamp-lichtpunt with WELKOM10: subtotal 5498, discount 550, goodsTotal 4948, shipping 495, total 5443, vat 945.
  - "four units cost all four @D1": mok-kampvuur + sokken-pad + shirt-duin + muts-ijs: subtotal 6739, total 6739, vat 1170, line totals sum to subtotal.
  - "vat is rounded once over the total @B3": mok-kampvuur + slaapzak-noorderlicht: total 9895, vat 1717.
  - "a used code gives no discount @B1": codeUsed true → discount 0.
- [ ] **Step 2: Write the failing cart tests:** add then read gives one line, adding the same variant again increments it; `setQuantity(key, '99')` ok; `'100'` → `{ ok: false, message: 'Je kunt maximaal 99 stuks bestellen' }` and quantity unchanged `@M2`; `'0'`, `'-1'` `@D2`, `''`, `'abc'`, `'2,5'`, `'1e2'` → refused with `copy.quantityInvalid`, quantity unchanged; lamp-lichtpunt `'4'` → `'Nog 3 op voorraad'` `@B4`; a variant with stock 0 → `addToCart` refused with `'Uitverkocht'`; `applyCode(' welkom10 ')` ok; `applyCode('GRATIS')` → `'Deze kortingscode is niet geldig'`; with `codeUsed` → `'Deze kortingscode heb je al gebruikt'` `@B1`; every size of jas-fjord can be added `@M1`.
- [ ] **Step 3: Run** `npx vitest run test/pricing.test.ts test/cart.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implement** `pricing.ts` and `cart.ts`; add `quantityInvalid: 'Kies een heel aantal vanaf 1'`, the messages above and the discount messages to `src/copy.ts`. Quantity input accepts only `/^\d+$/`.
- [ ] **Step 5: Run** the tests. Expected: PASS.
- [ ] **Step 6: Commit** `feat: add correct pricing and basket operations`.

### Task 4: Checkout, orders and the simulated bank

**Files:**
- Create: `src/server/postcode.ts`, `src/server/delivery.ts`, `src/server/orders.ts`
- Test: `test/postcode.test.ts`, `test/delivery.test.ts`, `test/orders.test.ts`

**Interfaces:**
- Consumes: Tasks 2 and 3.
- Produces:
  - `normalisePostcode(input: string): string | null`
  - `earliestDelivery(nowMs: number): string` (ISO date), `isDeliveryDay(isoDate: string, nowMs: number): boolean`
  - `interface DeliveryDetails { name: string; street: string; postcode: string; city: string; email: string; deliveryDate: string }`
  - `type OrderStatus = 'wacht'|'betaald'|'mislukt'|'geannuleerd'`
  - `interface Order { id: string; createdAt: number; paidAt?: number; status: OrderStatus; lines: CartLine[]; totals: Totals; delivery: DeliveryDetails }`
  - `type Outcome = 'gelukt'|'mislukt'|'geannuleerd'|'timeout'`
  - `startCheckout(d: DeliveryDetails): { ok: true; orderId: string } | { ok: false; errors: Partial<Record<keyof DeliveryDetails, string>> }`: validates, removes earlier `wacht` orders, creates one `wacht` order with the current totals.
  - `completePayment(orderId: string, outcome: Outcome): { outcome: Outcome; order: Order }`: idempotent; a second call for an order no longer `wacht` returns it unchanged.
  - `displayStatus(o: Order, nowMs: number): string` → Betaald (<1 min after paidAt), In behandeling (1 to 3), Verzonden (3 to 6), Bezorgd (≥6), Betaling mislukt, Geannuleerd.
  - `listOrders(): Order[]`: newest first, never `wacht`.
  - `resetShop(): void`

- [ ] **Step 1: Write the failing tests:**
  - Postcode: `'1234 AB'` and `'1234ab'` → `'1234 AB'` `@B8`; `'0123 AB'` `@B8`, `'1234 SA'`, `'1234 sd'`, `'1234 SS'`, `'12345 AB'`, `'1234  AB'` → `null`.
  - Delivery (2027-03-01 is a Monday): from Fri 2027-03-05 earliest is `2027-03-06`; from Sat 03-06 → `2027-03-08`; from Sun 03-07 → `2027-03-08`; `isDeliveryDay('2027-03-07', …)` false `@B2`; a date before the earliest false.
  - Orders: gelukt → status betaald, cart empty, stock lowered by the quantities, `codeUsed` true when a code was applied; mislukt and timeout → status mislukt, cart and code kept; geannuleerd → status geannuleerd, items still in the cart, code not used `@D3`; `completePayment` twice on one order changes nothing the second time `@B5`; `startCheckout` twice then nothing paid → `listOrders()` empty and cart intact (Review Focus 5); `displayStatus` at 0, 59 s, 1, 2:59, 3, 5:59 and 6 minutes after paidAt gives Betaald, Betaald, In behandeling, In behandeling, Verzonden, Verzonden, Bezorgd; geannuleerd stays Geannuleerd at 10 minutes; `startCheckout` with bad postcode or a Sunday returns field errors.
- [ ] **Step 2: Run** `npx vitest run test/postcode.test.ts test/delivery.test.ts test/orders.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the three modules; order ids like `KK-` plus 6 digits; dates computed in Europe/Amsterdam.
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add checkout, order lifecycle and the simulated bank`.

### Task 5: Search and the async API layer

**Files:**
- Create: `src/server/search.ts`, `src/api/index.ts`, `src/api/latency.ts`
- Test: `test/search.test.ts`, `test/api.test.ts`

**Interfaces:**
- Consumes: everything in `src/server`.
- Produces (all `async`, the only module the UI imports for data):
  - `searchProducts(term: string): Product[]` (server; case-insensitive over name and description; empty term → `[]`)
  - `api.products(category?: Category)`, `api.product(id)`, `api.search(term)`, `api.cart(): Promise<{ lines: CartLine[]; code?: string; totals: Totals; recovered: boolean }>`, `api.add(productId, size?, qty?)`, `api.setQuantity(key, input)`, `api.remove(key)`, `api.applyCode(input)`, `api.removeCode()`, `api.startCheckout(d)`, `api.pay(orderId, outcome)`, `api.orders(): Promise<(Order & { label: string })[]>`, `api.reset()`
  - `latency(): Promise<void>`: random 150 to 400 ms; `api.search` waits a fixed 100 ms; `latency` is a no-op when `import.meta.env.MODE === 'test'`.
  - `api.pay` holds one in-flight promise per orderId, so a double click returns the same result (Review Focus 3).

- [ ] **Step 1: Write the failing tests:** `searchProducts('TENT')` contains tent-horizon; `searchProducts('')` is empty; two concurrent `api.pay(id, 'gelukt')` calls resolve to the same order and `listOrders()` has one paid order; `api.cart()` after `api.add('mok-kampvuur')` shows units 1.
- [ ] **Step 2: Run** `npx vitest run test/search.test.ts test/api.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the modules.
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add search and the async API layer`.

### Task 6: Shop UI, browsing and basket

**Files:**
- Create: `src/App.tsx`, `src/copy.ts` (extend), `src/styles.css`, `src/components/Header.tsx`, `src/components/Footer.tsx`, `src/components/ProductCard.tsx`, `src/components/QuantityInput.tsx`, `src/components/Notice.tsx`, `src/pages/Catalogue.tsx`, `src/pages/ProductPage.tsx`, `src/pages/SearchPage.tsx`, `src/pages/Basket.tsx`
- Modify: `src/main.tsx`

**Interfaces:**
- Consumes: `api` from Task 5, `formatEuro`.
- Produces: routes `#/` (catalogue with category filter), `#/product/:id`, `#/zoeken?q=`, `#/mandje`; header with logo text "Koninklijke Kampert Shop", search box and basket badge (`totals.units`); footer with "Versie {__BUILD_ID__}" and the "Shop opnieuw beginnen" link (confirm dialog, then `api.reset()`); a notice when `recovered` is true; "Toegevoegd" confirmation on add. Every control has a visible label or accessible name and a visible focus style. Layout works from 320 px wide.

- [ ] **Step 1: Set up Playwright** in `playwright.config.ts`: `webServer` runs `npm run build:e2e && npx vite preview --outDir dist-e2e --port 4173`, passing `BUGS` (default `none`) and `OUT_DIR=dist-e2e` through `webServer.env`; `build:e2e` is a plain `vite build`.
- [ ] **Step 2: Write the failing e2e tests** in `e2e/browse.spec.ts` and `e2e/basket.spec.ts`: catalogue shows every category and filters by one; product jas-fjord shows sizes and adds size M with "Toegevoegd" and badge 1; search "TENT" lists Tent Horizon; the Task 3 baskets show the same subtotal, shipping, total and BTW in the basket; quantity "abc" shows `copy.quantityInvalid` and no "NaN" anywhere on the page; "Shop opnieuw beginnen" clears the basket; the footer shows "Versie" plus the build id; with `server:state` set to junk the page shows the recovery notice.
- [ ] **Step 3: Run** `npx playwright test e2e/browse.spec.ts e2e/basket.spec.ts`. Expected: FAIL.
- [ ] **Step 4: Implement** the pages and components; a basket line shows unit price, quantity input, line total and a remove button; the summary shows subtotal, discount, shipping, total and "waarvan BTW".
- [ ] **Step 5: Run** the same tests. Expected: PASS.
- [ ] **Step 6: Commit** `feat: add browsing and basket screens`.

### Task 7: Checkout, bank, confirmation and order history screens

**Files:**
- Create: `src/pages/Delivery.tsx`, `src/pages/Review.tsx`, `src/pages/Bank.tsx`, `src/pages/Confirmation.tsx`, `src/pages/Orders.tsx`
- Modify: `src/App.tsx`, `src/copy.ts`

**Interfaces:**
- Consumes: `api.startCheckout`, `api.pay`, `api.orders`, `earliestDelivery`.
- Produces: routes `#/bezorging`, `#/betalen` ("Overzicht en betalen", a real `<button>` "Betalen" that disables while busy), `#/bank/:orderId` (visibly separate "Oefenbank" style, buttons Betaling gelukt, Betaling mislukt, Annuleren, Geen reactie), `#/bevestiging/:orderId`, `#/bestellingen`. "Geen reactie" shows a waiting state and calls `api.pay(id, 'timeout')` after 20 000 ms. Failure and time-out show the friendly `copy.paymentFailed` with a retry link to the basket; cancel shows "Betaling geannuleerd". Mijn bestellingen re-renders every 15 s so statuses move. The bank and confirmation routes use `navigate(..., { replace: true })` so the back button does not re-enter a finished payment.

- [ ] **Step 1: Write the failing e2e tests** in `e2e/route.spec.ts` and `e2e/payment.spec.ts`, as listed under Task 8's route and payment bullets.
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement** the pages; the delivery form shows field errors from `startCheckout` beside each labelled field.
- [ ] **Step 4: Run** them. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add checkout, bank, confirmation and order history screens`.

### Task 8: Non-functional e2e suite and the e2e matrix

The route and payment specs below are written in Task 7; this task adds the non-functional spec, the tags and the matrix.

**Files:**
- Create: `e2e/helpers.ts`, `e2e/nonfunctional.spec.ts`, `scripts/e2e-matrix.ts`
- Modify: `e2e/route.spec.ts`, `e2e/payment.spec.ts`, `e2e/basket.spec.ts`

**Interfaces:**
- Produces: correct-behaviour tests carry `@<id>` in the title where a bug changes them; `npm run e2e:matrix` (spawns Playwright with an `env` object, no shell) runs, per UI bug (S1, S2, M4, B5, B6), the suite with `BUGS=<id> --grep-invert @<id>` plus `e2e/bugs/<id>.spec.ts`, and finally `BUGS=start` with every start tag inverted.

- [ ] **Step 1: Write the tests:**
  - route: catalogue → jas-fjord size M → basket → WELKOM10 → delivery (valid data, earliest date) → pay → Betaling gelukt → confirmation shows the order id → Mijn bestellingen shows it Betaald; with `page.clock` advanced 6 minutes it shows Bezorgd; refresh on `#/mandje` keeps the page.
  - basket (extends Task 6's spec): the Task 3 example baskets show the same totals on the review and bank pages as in the basket.
  - payment @S1 @D3 @B5: mislukt shows `copy.paymentFailed` and no text matching `/Exception|at \w+ \(/`; Geen reactie with the clock advanced 20 s shows the failure and keeps the basket; Annuleren shows "Betaling geannuleerd", Mijn bestellingen shows Geannuleerd after reload and the basket still has the items; double click on Betalen gives one order; back after confirmation does not create a second order.
  - nonfunctional @S2 @M4 @B6: axe finds no serious or critical violations on every route; at 320 × 640 the "Afrekenen" button is within the viewport after scrolling vertically and the page has no horizontal scroll; Tab and Enter alone complete the route from basket to bank; searching "tent" shows results within 300 ms of the input settling.
  - Reset: "Shop opnieuw beginnen" clears basket and orders.
- [ ] **Step 2: Run** `npm run e2e`. Expected: all PASS against `BUGS=none`.
- [ ] **Step 3: Commit** `test: add the non-functional e2e suite and the e2e matrix`.

### Task 9: Answer key generator

**Files:**
- Create: `scripts/sleutel.ts`, `scripts/baskets.ts`, `scripts/pricing-for.ts`, `docs/bekende-artefacten.md`
- Test: `scripts/sleutel.test.ts`

**Interfaces:**
- Consumes: `loadRegistry`, `defineFor`, `out/build.json`, `src/server/pricing.ts`.
- Produces:
  - `pricingFor(active: BugId[]): Promise<typeof priceBasket>`: bundles `src/server/pricing.ts` with esbuild using `defineFor(active)` into `out/tmp/pricing-<hash>.mjs` and imports it. No runtime flag parameter in `src/`.
  - `EXAMPLE_BASKETS: { name: string; lines: CartLine[]; code?: string }[]`: the six Task 3 baskets that have lines (1× shirt-duin, 3× muts-ijs, WELKOM10 on trui-heide, the @M3, @D1 and @B3 baskets) plus "D1 en M3 samen" (shirt-duin 1, muts-ijs 1, mok-kampvuur 2, WELKOM10; correct total 5836, with D1 alone 5435, with D1 and M3 4940), "D2 negatief" (tent-horizon 1, slaapzak-noorderlicht −1, quantities passed raw) and "veel stuks" (muts-ijs 6).
  - `npm run sleutel` writes `out/antwoordsleutel.md` (Dutch): build id and date, per active bug every registry field, a table per example basket with correct vs this build's subtotal, discount, shipping, total and BTW, then the content of `docs/bekende-artefacten.md`.
- `docs/bekende-artefacten.md` (Dutch) lists the spec's known artefacts: editable `server:*` storage, data per browser, simulated latency, the bank page being part of the same site.

- [ ] **Step 1: Write the failing test:** with `active = []` the generated key's "correct" and "deze build" columns are equal for every basket; with `['M3']` they differ only for "shipping is judged after discount" (correct total 5443, build 4948); with `['D1','M3']` "D1 en M3 samen" shows correct 5836, build 4940; the key contains the build id from a fixture `build.json`.
- [ ] **Step 2: Run** `npx vitest run scripts/sleutel.test.ts`. Expected: FAIL (M3 is implemented in Task 10; until then mark the bug cases `it.todo` and enable them there).
- [ ] **Step 3: Implement** the scripts and the artefacts doc.
- [ ] **Step 4: Run** the test and `npm run build && npm run sleutel`. Expected: PASS; `out/antwoordsleutel.md` exists and `dist/` contains none of its text.
- [ ] **Step 5: Commit** `feat: generate the jury's answer key from the registry and the build`.

### Bug tasks: shared steps

Every bug task below follows these steps per bug; the task lists only what is specific.

1. Write `test/bugs/<id>.test.ts` (or `e2e/bugs/<id>.spec.ts` for UI bugs) inside `describe.runIf(__BUG_<id>__)` asserting the spec's deviation with the values given.
2. Run it with `npx cross-env BUGS=<id> ...`. Expected: FAIL.
3. Implement the deviation behind `if (__BUG_<id>__)` (or a ternary) at the place named, as an ordinary-looking mistake per Global Constraints.
4. Run `npx cross-env BUGS=<id> vitest run` (or `npx cross-env BUGS=<id> playwright test --grep-invert @<id>` plus the bug spec). Expected: the bug test passes, everything not tagged `@<id>` passes.
5. Complete the bug's entry in `bugs/registry.yaml` (all fields, Dutch, repro steps from the UI). Do not plant marker strings; verify-dist works from bundle diffs.

Then per task: `npm run test:matrix` and `npm run verify-dist` pass; commit `feat: add bugs <ids>`.

### Task 10: verify-dist and the pricing bugs M3, D1, D2

**Files:**
- Create: `scripts/verify-dist.ts`, `test/bugs/M3.test.ts`, `test/bugs/D1.test.ts`, `test/bugs/D2.test.ts`
- Modify: `src/server/pricing.ts`, `src/server/cart.ts`, `bugs/registry.yaml`, `scripts/sleutel.test.ts` (enable the bug cases)

**Interfaces:**
- Produces: `npm run verify-dist`, every build with a fixed `BUILD_ID`:
  - (a) builds `BUGS=none` and, per implemented bug, `BUGS=<id>`; fails if a bug's bundle is byte-identical to the none bundle (the bug is not compiled in).
  - (b) builds `BUGS=start`; fails if the app chunk (not `vendor`) of the none or start build contains a constant-condition remnant (`if(!0)`, `if(!1)`, `!0&&`, `!1&&`, `!0?`, `!1?`, `false&&`, `true&&`), which would mean disabled bug code was not removed.
  - (c) fails if `__BUG_`, any registry title or any line of `out/antwoordsleutel.md` appears in any build.
  - Prints the check, the bug and the file.

- M3 in `priceBasket`: shipping threshold compares the subtotal. Test: the "@M3" basket gives shipping 0, total 4948.
- D1 in `priceBasket`: once positive units ≥ 4, subtract one unit of the cheapest positive-line unit price from the subtotal; line totals unchanged. Tests: the "@D1" basket subtotal 5744; 3 units unchanged; 6× muts-ijs subtotal 9995 (5 charged); 2× sokken-pad + 2× shirt-duin subtotal 6240 (7490 − 1250).
- D2 in `setQuantity` lower bound and `priceBasket`: whole numbers down to −99 accepted; negative lines count in subtotal, not in D1's units or cheapest; no discount when subtotal ≤ 0; `startCheckout` allowed while total > 0, and at total ≤ 0 refused with `copy.totalTooLow` ("Je bestelling moet meer dan € 0,00 kosten"). Tests: tent-horizon 1 + slaapzak-noorderlicht −1 → subtotal 16000, total 16000; `setQuantity(key, '-100')` refused; badge `units` = sum including negatives.
- [ ] **Step 1:** write `scripts/verify-dist.ts` and prove each check can fail: build once with `build.minify: false` and expect (b) to FAIL; register a bug id with no code behind it and expect (a) to FAIL; undo both.
- [ ] **Step 2 to 6:** shared bug steps for M3, D1, D2; then `npm run test:matrix`, `npm run verify-dist`, commit.

### Task 11: Basket and payment bugs M1, M2, D3, S1

**Files:**
- Create: `test/bugs/M1.test.ts`, `test/bugs/M2.test.ts`, `test/bugs/D3.test.ts`, `e2e/bugs/S1.spec.ts`
- Modify: `src/server/cart.ts`, `src/server/catalogue.ts`, `src/server/orders.ts`, `src/pages/Bank.tsx`, `bugs/registry.yaml`

- M1 in `addToCart` + catalogue data: jas-fjord size XL returns `{ ok: true }` and adds nothing, via a plausible variant-key or size-list mismatch, not a product-id check. Test: add jas-fjord XL → ok, cart has no line, units 0; jas-fjord L adds normally.
- M2 in `setQuantity` and the input's `max`: values 68 to 99 and above silently become 67, no message; plus button stops at 67. Tests: `'68'` → ok, quantity 67; `'99'` → 67; `'150'` → 67; positive cap only (with D2 on, `'-50'` still accepted).
- D3 in `completePayment`: geannuleerd returns outcome geannuleerd but stores status betaald with paidAt, empties the cart and lowers stock. Test: after cancel `listOrders()[0].status === 'betaald'`, cart empty.
- S1 in `Bank.tsx`/`orders.ts`: on mislukt only, the screen shows a technical error block built from parts at runtime (gateway class name, internal host, merchant id, a few stack-like lines). Test (e2e): mislukt shows text matching `/Exception/` and `/at \w+ \(/`; time-out still shows only `copy.paymentFailed`.
- [ ] **Steps:** shared bug steps per bug; `npm run test:matrix`, `npm run e2e:matrix`, `npm run verify-dist`; commit.

### Task 12: Non-functional start bugs S2, M4

**Files:**
- Create: `e2e/bugs/S2.spec.ts`, `e2e/bugs/M4.spec.ts`
- Modify: `src/pages/Basket.tsx`, `src/pages/Review.tsx`, `bugs/registry.yaml`

- S2 in `Basket.tsx` as an inline style (no CSS class, so nothing lands in the CSS bundle when off): below 400 px the summary keeps a fixed width inside an `overflow: hidden` container, so "Afrekenen" is cut off. Test: at 360 × 640 the button's bounding box lies outside the viewport and cannot be scrolled into view; at 1280 wide it is visible.
- M4 in `Review.tsx`: "Betalen" is a clickable non-focusable element without keyboard handling; it still looks and works the same by mouse. Test: Tab through the review page never focuses it, Enter does nothing; a mouse click still pays.
- [ ] **Steps:** shared bug steps per bug; `npm run e2e:matrix`, `npm run verify-dist`; commit.

### Task 13: Reserve logic bugs B1, B2, B3, B4, B8

**Files:**
- Create: `test/bugs/B1.test.ts`, `B2.test.ts`, `B3.test.ts`, `B4.test.ts`, `B8.test.ts`
- Modify: `src/server/cart.ts`, `src/server/pricing.ts`, `src/server/delivery.ts`, `src/server/postcode.ts`, `bugs/registry.yaml`

- B1: `applyCode` and `priceBasket` ignore `codeUsed`. Test: after a paid order with WELKOM10, a second basket gets discount again.
- B2: `isDeliveryDay` and the date picker allow Sundays. Test: `isDeliveryDay('2027-03-07', fri)` true.
- B3: VAT rounded per line plus shipping and summed. Test: mok-kampvuur + slaapzak-noorderlicht → vat 1718.
- B4: `setQuantity` and `addToCart` skip the stock check (stock may go negative). Test: lamp-lichtpunt `'5'` ok; paying succeeds.
- B8: the postcode pattern lets a leading 0 through and refuses lowercase letters. Tests: `'0123 AB'` → `'0123 AB'`; `'1234ab'` → null.
- [ ] **Steps:** shared bug steps per bug; `npm run test:matrix`, `npm run verify-dist`; commit.

### Task 14: Reserve bugs B5, B6, B7

**Files:**
- Create: `e2e/bugs/B5.spec.ts`, `e2e/bugs/B6.spec.ts`, `test/bugs/B7.test.ts`
- Modify: `src/pages/Bank.tsx`, `src/pages/Confirmation.tsx`, `src/server/orders.ts`, `src/api/index.ts`, `src/server/cart.ts`, `bugs/registry.yaml`

- B5: the bank route is pushed, not replaced, and `completePayment` creates a fresh paid copy when called for an order that is no longer `wacht`. Test (e2e): pay gelukt, go back, choose Betaling gelukt again → Mijn bestellingen shows two paid orders.
- B6: `searchProducts` takes about 8 s for terms containing "tent" (an ordinary-looking slow path, not a hard-coded sleep on the literal). Test (e2e): searching "tent" takes more than 5 s; "muts" stays under 300 ms.
- B7 (step A variant): cart lines in `server:state` carry the unit price captured when added, and pricing uses that stored price. Test: edit the stored unit price of a line to 1 cent, `api.cart()` total reflects it and checkout succeeds.
- [ ] **Steps:** shared bug steps per bug; `npm run test:matrix`, `npm run e2e:matrix`, `npm run verify-dist`; commit.

### Task 15: PO wish list, README and the release build

**Files:**
- Create: `docs/po-wensen.md`, `README.md`
- Modify: `bugs/active.yaml` (confirm the 9 start ids)

- `docs/po-wensen.md` (Dutch): focus areas Winkelmandje en prijzen; Afrekenen en betalen; Mobiel gebruik en toegankelijkheid. Wishes, each one line: maximaal 99 stuks per product; verzending gratis vanaf € 50 na korting, anders € 4,95; `WELKOM10` is de enige actie en geeft eenmalig 10% per klant; geen andere kortingen of acties; bezorgen van maandag tot en met zaterdag, vanaf de eerstvolgende bezorgdag; een geannuleerde betaling zet de artikelen terug in het mandje; niet meer bestellen dan op voorraad is; geldige Nederlandse postcode; de shop werkt op een telefoon en volledig met het toetsenbord; foutmeldingen zijn begrijpelijk voor een klant. Mark the file "concept, ter controle door Martijn".
- `README.md`: build with a profile (`npx cross-env BUGS=start npm run build`), switch a bug (edit `bugs/active.yaml`), generate the key, run `test:matrix`, `e2e:matrix`, `verify-dist`, upload `dist/` contents to `/webshop/`, and the hosting check (open `/webshop/`, refresh on `#/mandje`, build id in the footer matches the key).
- [ ] **Step 1:** write both files.
- [ ] **Step 2: Run** `npm run test:matrix && npm run e2e && npm run e2e:matrix && npm run verify-dist && npm run build && npm run sleutel`. Expected: all green; `out/antwoordsleutel.md` lists exactly the 9 start bugs and the build id in `dist/`.
- [ ] **Step 3: Run** a manual smoke test of `npm run preview` with the start build: each of the 9 start bugs reproduces by its registry steps.
- [ ] **Step 4: Commit** `docs: add the PO wish list and the README; release build for the start set`.

Martijn uploads `dist/` and walks the hosting check himself; his test run decides which reserve bugs go on and starts the step B plan.
