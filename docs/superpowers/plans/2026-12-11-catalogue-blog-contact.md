# Catalogue pages, blog, contact and easter egg Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Grow the catalogue to 40 products with labels, sorting and server-side pages, add seeded bugs P1 to P4, a page 99 easter egg, a blog with one post and a contact page.

**Architecture:** The fake server (`src/server/`) gains `browse.ts`, which filters, sorts and pages the catalogue and answers page 99 and out-of-range pages; `GET producten` returns one page. The client reads filter, sort and page from the URL. Bugs follow the existing pattern: a `__BUG_<id>__` flag, a registry entry, a proof file and the profile lists in `scripts/`.

**Tech Stack:** Vite, React 18, TypeScript, MSW, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-11-catalogue-blog-contact-design.md`

## Global Constraints

- All shop copy is Dutch; every new Dutch sentence is listed in the final report for Martijn's line-by-line read. British English in code comments and docs; no em-dash anywhere.
- Comments: one line at most, only where the code does not say it already.
- 12 products per page; 40 products in total; every category holds at most 12 products, so a category on its own is always one page.
- The 20 existing products keep their id, name, price, category and position; new products are appended after `kookstel-vlam`, so page 1 of Alle in standaard order is unchanged.
- Sort values in the URL and API: `standaard`, `prijs-op`, `prijs-af`, `naam`. Label values: `nieuw`, `populair`. Query keys: `categorie`, `label`, `sortering`, `pagina`.
- Bug placement: P1 in `bugs/active.yaml` only (fixed in build 2); P2 in `bugs/active-build2.yaml` only; P3 and P4 `set: reserve`, in neither list.
- Easter egg copy, verbatim: heading `I got 99 problems, but a bug ain't one.` (with `lang="en"`), then `Jij bent verder gekomen dan de kaart reikt.`, then `Codewoord: Luchtballon`.
- The word `Luchtballon` (any case) never appears as plain text in a built bundle.
- Blog routes `/blog` and `/blog/blog-1`; contact route `/contact`; both linked from header and footer.
- Run test commands one at a time, never in parallel (shared ports and build folders).

## Review Focus

1. A stale `server:state` from the live build (20 products' stock only) must keep working: new products are addable and the M2 cap uses the full variant count. Test in Task 1.
2. A hand-typed URL with junk (`pagina=abc`, `pagina=0`, `pagina=-1`, `sortering=x`, `label=x`) must not show the general failure notice: junk page shows "Deze pagina bestaat niet", junk sort or label falls back to standaard or no label. Tests in Tasks 2 and 4.
3. Changing filter or sort while on page 3 must land on page 1, not on an empty or missing page. Test in Task 4.
4. Header with two extra links at 320 and 360 px must not scroll sideways and links stay at least 44 px tall (existing checks in `e2e/browse.spec.ts`). Covered by running them in Task 6.
5. Search results show labels too and are not paginated, also for a one-letter term that hits almost every product (Martijn, 2026-12-11: teams may suggest search pagination as a feature). Test in Task 4.

---

### Task 1: Catalogue data and labels

**Files:**
- Modify: `src/server/types.ts`, `src/server/catalogue.ts`, `src/server/details.ts`, `src/server/store.ts`, `src/components/ProductCard.tsx`, `src/copy.ts`
- Modify: `src/server/cart.ts` (`clampBulk`), `bugs/registry.yaml` (M2 entry), `README.md` (M2 note)
- Test: `test/catalogue.test.ts`, `test/store.test.ts`

**Interfaces:**
- Produces: `type Label = 'nieuw' | 'populair'`; `ProductDetails.labels: Label[]` (replaces `badge`); `copy.labels: Record<Label, string>` = `{ nieuw: 'Nieuw', populair: 'Populair' }`; `products` with 40 entries.

Category counts after the change: Jassen 8 (+5, sized), Truien en shirts 8 (+4, sized), Accessoires 12 (+8), Kamperen 12 (+3). That gives 104 variants. M2 stays at 67 (Martijn, 2026-12-11): `clampBulk` in `src/server/cart.ts` uses a fixed ceiling of 67 instead of deriving it from the variant count, and the M2 registry text and the README drop the sentence about variants. Labels: 14 products carry `nieuw`, 14 carry `populair`, 4 of them carry both; the four current badges keep their label. Names follow the current style and are placeholders until Martijn's list arrives.

- [ ] **Step 1: Write failing tests** in `test/catalogue.test.ts`: `has 40 products with unique ids`; `holds at most 12 products per category` with the counts above; `labels 14 products nieuw and 14 populair, 4 both`; `keeps the first 20 products in their current order` (ids listed); `defines 104 variants`. In `test/store.test.ts`: `fills stock for products missing from a stored state` (store a state with only the old 48 keys and one changed value, read it, expect 104 keys and the changed value kept).
- [ ] **Step 2: Run** `npx vitest run test/catalogue.test.ts test/store.test.ts`; expected FAIL on counts and stock fill.
- [ ] **Step 3: Implement**: add the 20 products with details (features, specs, two reviews each), replace `badge` by `labels`, render one `card-label` sticker per label in `ProductCard`, and in `readState` fill keys missing from `stock` with `initialStock()` values.
- [ ] **Step 4: Fix the M2 ceiling at 67** and remove the variant sentence from its registry `actual` and the README. Run `npx cross-env BUGS=M2 npx vitest run` and `npx vitest run`; expected PASS with the M2 proofs unchanged (still 67).
- [ ] **Step 4b: Check B6 still ends.** Its relevance sort grows with the corpus; run `npx cross-env BUGS=B6 npx playwright test e2e/bugs/B6.spec.ts` and, if a search for a term with tent in it now takes more than about 10 s or hangs, trim the corpus that `byRelevance` reads so the delay stays as it is today.
- [ ] **Step 5: Commit** `feat: grow the catalogue to 40 products with labels`.

### Task 2: Server-side browsing

**Files:**
- Create: `src/server/browse.ts`
- Modify: `src/server/http.ts` (`GET producten` route), `src/copy.ts`
- Test: `test/browse.test.ts`, `test/http.test.ts`

**Interfaces:**
- Consumes: `products`, `Label` from Task 1.
- Produces:
  - `type Sort = 'standaard' | 'prijs-op' | 'prijs-af' | 'naam'`
  - `interface CataloguePage { products: Product[]; total: number; page: number; pages: number }`
  - `type Browse = { kind: 'page'; page: CataloguePage } | { kind: 'egg'; word: string } | { kind: 'missing' }`
  - `browse(q: { category?: Category; label?: Label; sort: Sort; page: number }): Browse` and `parseBrowse(query: URLSearchParams): { category?: Category; label?: Label; sort: Sort; page: number } | null` (null when `pagina` is not a positive integer).
  - `eggWord(): string` returns `Luchtballon`, decoded from a reversed base64 string in the source.
  - `PAGE_SIZE = 12`, `EGG_PAGE = 99`.
  - HTTP: 200 `CataloguePage`; 200 `{ egg: string }` for page 99; 404 `{ ok: false, message: copy.pageMissing }` for any other out-of-range or junk page. `copy.pageMissing = 'Deze pagina bestaat niet'`.

Rules: unknown `categorie`, `label` or `sortering` values are ignored (no filter, standaard). No `pagina` means 1. `naam` sorts with `localeCompare(b, 'nl')`. Prices sort on the amount in cents, ties keep catalogue order. Page 99 returns the egg for any filter and sort.

- [ ] **Step 1: Write failing tests** in `test/browse.test.ts` (bug-free profile): `pages Alle into 12, 12, 12 and 4`; `every product appears exactly once across the pages` for every category (none and four) x label (none and two) x sort combination; `prijs-op puts the cheapest first and the most expensive last`; `combines a category and a label`; `returns the egg on page 99 for any filter`; `returns missing for page 0, -1, abc and one past the last`; `eggWord() is Luchtballon`; `no list size breaks the P1 rule` (for every combination, N <= 11 * ceil(N / 12) + 2). In `test/http.test.ts`: status and body of the three reply shapes.
- [ ] **Step 2: Run** `npx vitest run test/browse.test.ts test/http.test.ts`; expected FAIL (module missing).
- [ ] **Step 3: Implement** `browse.ts` and the route.
- [ ] **Step 4: Run** `npx vitest run`; expected PASS.
- [ ] **Step 5: Commit** `feat: page, sort and filter the catalogue in the fake server`.

### Task 3: Server bugs P1, P2 and P4

**Files:**
- Modify: `src/server/browse.ts`, `src/bugs.d.ts`, `scripts/flags.ts` (`BugId`), `scripts/verify-dist.ts` (`IMPLEMENTED`, `BUILD2_BUGS`), `scripts/start-proof.ts` (`FIXED_IN_BUILD2` gains `P1`), `bugs/active.yaml` (+P1), `bugs/active-build2.yaml` (+P2), `bugs/registry.yaml`, `README.md`
- Test: `test/bugs/P1.test.ts`, `test/bugs/P2.test.ts`, `test/bugs/P4.test.ts`; tag tests in `test/browse.test.ts` that a bug legitimately breaks with `@P1`, `@P2`, `@P4`

**Interfaces:**
- Consumes: `browse`, `PAGE_SIZE` from Task 2.

Mechanisms (only when the flag is on):

```ts
// P1, applied only when pages > 1
const start = (page - 1) * (PAGE_SIZE - 1);
const end = Math.min(start + PAGE_SIZE, list.length - 1);
```

- P2: `prijs-op` and `prijs-af` compare `formatEuro(price)` strings with `<` instead of the cents.
- P4: `total` is the length of the list before the label filter; `pages` stays correct.

Registry entries, Dutch, focus `Producten zoeken en bladeren`, category `functioneel`: P1 `set: start`, severity `middel`, poWish "Elk product staat precies één keer in de lijst."; P2 `set: reserve`, `middel`, poWish "Sorteren op prijs gaat op het bedrag."; P3 `set: reserve`, `laag`, poWish "Filter en sortering blijven staan bij het bladeren." (code in Task 5); P4 `set: reserve`, `laag`, poWish "Het aantal producten hoort bij het gekozen filter.". P1's `actual` names the duplicates at each boundary and that the last product of the current order is missing, with prijs oplopend (most expensive missing) as the repro.

- [ ] **Step 1: Write the proofs**: `P1.test.ts` (for every combination with more than one page: each boundary repeats exactly one product, the union of the pages is the list minus its last product; one-page lists are exact; mirror test with `skipIf(__BUG_P1__)`); `P2.test.ts` (with `prijs-op`, € 9,95 Mok Kampvuur comes after a product of € 89,00); `P4.test.ts` (label `nieuw` on Alle reports total 40).
- [ ] **Step 2: Run** `npx cross-env BUGS=P1 npx vitest run test/bugs/P1.test.ts`; expected FAIL (flag undeclared or behaviour absent). Same for P2 and P4.
- [ ] **Step 3: Implement** the flags, mechanisms, registry entries and profile lists; README: P1 joins S1, M4, D3, M1 as fixed in build 2, and the reserve list gains P2 to P4.
- [ ] **Step 4: Run** `npm run test:matrix`; expected PASS for every profile.
- [ ] **Step 5: Commit** `feat: seed pagination and sorting bugs P1, P2 and P4`.

### Task 4: Catalogue UI

**Files:**
- Modify: `src/api/index.ts`, `src/pages/Catalogue.tsx`, `src/copy.ts`, `src/styles.css`
- Create: `src/components/Pagination.tsx`, `src/components/EggPage.tsx`
- Modify: `e2e/pages/home-page.ts`, existing specs that open a product beyond page 1 of Alle
- Test: `e2e/catalogue.spec.ts`

**Interfaces:**
- Consumes: HTTP shapes from Task 2.
- Produces: `api.catalogue(q: { categorie?: string; label?: string; sortering?: string; pagina?: string }): Promise<Browse>` (maps 404 with a router body to `{ kind: 'missing' }`, like `orNull`); `HomePage.label(name)`, `HomePage.sortBy(value)`, `HomePage.page(n)`, `HomePage.cards`.

UI: category row as now; a second row `Nieuw`, `Populair` (`aria-pressed`, one at a time, click again to clear); a `<select>` labelled `Sorteren` with Standaard, Prijs oplopend, Prijs aflopend, Naam A-Z; above the list `40 producten`; below it a `nav` labelled `Paginas` with Vorige, page numbers (`aria-current="page"`), Volgende and `Pagina 2 van 4`. Changing filter or sort drops `pagina`. Missing page: `Deze pagina bestaat niet` with a link `Naar pagina 1`. The page title stays `Alle producten`. Specs that open a Kamperen product from home filter on Kamperen first (all categories are one page).

- [ ] **Step 1: Write failing e2e tests** in `e2e/catalogue.spec.ts`: `pages Alle into four pages with twelve, twelve, twelve and four cards @P1`; `sorts by price ascending and descending @P2`; `filters on Nieuw and combines it with a category @P4`; `keeps the label on page 2 @P3`; `a new filter or sort goes back to page 1`; `pagina=abc, 0 and 5 show Deze pagina bestaat niet without the failure notice`; `unknown sortering and label fall back to the full list`; `pagina=99 shows the easter egg with the codeword`; `search shows labels and all hits on one page, also for the term e`.
- [ ] **Step 2: Run** `npx playwright test e2e/catalogue.spec.ts`; expected FAIL.
- [ ] **Step 3: Implement** the client and page objects; fix the existing specs that the pagination moves products for.
- [ ] **Step 4: Run** `npm run e2e`; expected PASS.
- [ ] **Step 5: Commit** `feat: catalogue pages, sorting, label filters and the page 99 egg`.

### Task 5: Browser bug P3

**Files:**
- Modify: `src/components/Pagination.tsx`, `src/bugs.d.ts`, `scripts/flags.ts`, `scripts/start-proof.ts` (`uiBugs` gains `P3`), `scripts/verify-dist.ts` (`IMPLEMENTED`)
- Test: `e2e/bugs/P3.spec.ts`

With `__BUG_P3__` the page links keep `categorie` and `sortering` but drop `label`.

- [ ] **Step 1: Write** `e2e/bugs/P3.spec.ts`: on Nieuw, going to page 2 shows the Alle page 2 cards and `Nieuw` has `aria-pressed="false"`.
- [ ] **Step 2: Run** `npm run e2e:matrix`; expected FAIL for profile P3.
- [ ] **Step 3: Implement** the flag in the link builder.
- [ ] **Step 4: Run** `npm run e2e:matrix` and `npm run verify-dist`; expected PASS.
- [ ] **Step 5: Commit** `feat: seed reserve bug P3, the label lost on page 2`.

### Task 6: Blog and contact

**Files:**
- Create: `src/blog.ts`, `src/pages/Blog.tsx`, `src/pages/BlogPost.tsx`, `src/pages/Contact.tsx`, `src/server/contact.ts`
- Modify: `src/App.tsx`, `src/components/Header.tsx`, `src/components/Footer.tsx`, `src/server/http.ts`, `src/api/index.ts`, `src/copy.ts`, `e2e/pages/header.ts`, `e2e/pages/footer.ts`
- Create: `e2e/pages/blog-page.ts`, `e2e/pages/contact-page.ts`
- Test: `e2e/content.spec.ts`, `test/contact.test.ts`

**Interfaces:**
- Produces: `posts: { id: 'blog-1'; title: 'Kamperen aan de Oostveense plassen'; intro: string; body: BlogPart[] }[]`, where a `BlogPart` is text or a product link by id; `POST contact` with `{ naam, email, bericht }` returning 200 `{ ok: true }` or 422 with field errors, using the same email check as `validateDelivery` (export `validEmail` from `orders.ts`); `api.contact(...)`.

The post is a light advertising story in Dutch: the items you must not forget when camping at the Oostveense plassen, each linking to its product; no facts about the place beyond the name. Contact fields Naam, E-mailadres, Bericht, all required (`Vul dit veld in`); success text `Bedankt voor je bericht. We reageren binnen twee werkdagen.`; nothing is stored.

- [ ] **Step 1: Write failing tests**: `test/contact.test.ts` (accepts a full message, refuses each empty field, accepts an email with a space as delivery does); `e2e/content.spec.ts` (`the header and footer link to Blog and Contact`; `the blog lists one post and opens /blog/blog-1`; `every product link in the post opens its product`; `the contact form asks for every empty field and thanks after sending`; `a failed contact call shows the failure notice`).
- [ ] **Step 2: Run** `npx vitest run test/contact.test.ts` and `npx playwright test e2e/content.spec.ts`; expected FAIL.
- [ ] **Step 3: Implement** pages, routes, server route and links.
- [ ] **Step 4: Run** `npm test` and `npm run e2e`, including the 320 and 360 px checks in `e2e/browse.spec.ts`; expected PASS.
- [ ] **Step 5: Commit** `feat: add the blog and the contact page`.

### Task 7: Jury documents, key and release check

**Files:**
- Modify: `docs/po-wensen.md`, `docs/bekende-artefacten.md`, `scripts/sleutel.ts`, `scripts/sleutel.test.ts`, `scripts/verify-dist.ts`, `README.md`

- `po-wensen.md` gains `## Producten zoeken en bladeren` with the four rules from the spec.
- `bekende-artefacten.md` gains: "Nieuw en Populair zijn labels die de shop aan een product geeft; ze volgen niet uit een datum of verkoopcijfers." and "Pagina 99 van de catalogus is een easter egg, geen fout."
- The key gains `## Easter egg`: where it is (`#/?pagina=99`), the codeword `Luchtballon`, "geen fout", and that the team that reports the codeword first wins a big chocolate easter egg.
- `verify-dist` fails when any built file contains `luchtballon` (case-insensitive).

- [ ] **Step 1: Write failing tests**: `sleutel.test.ts` expects the `## Easter egg` section with `Luchtballon`; a `verify-dist` unit check that flags a file containing `Luchtballon`.
- [ ] **Step 2: Run** `npx vitest run scripts/`; expected FAIL.
- [ ] **Step 3: Implement** the docs, key section and dist check.
- [ ] **Step 4: Run** the full release chain from the README: `npm run test:matrix && npm run e2e && npm run e2e:matrix && npm run verify-dist && npm run build && npm run build:build2 && npm run sleutel`; expected PASS, and `out/antwoordsleutel.md` lists P1 "(opgelost in build 2)", P2 "(nieuw in build 2)" and the easter egg.
- [ ] **Step 5: Commit** `docs: PO wishes, artefacts and answer key for browsing and the egg`.

Final report: list every new Dutch sentence (products, registry, blog, contact, catalogue UI, docs) for Martijn's line-by-line read, and the build ids of `dist/` and `dist-build2/`. Uploading stays with Martijn.
