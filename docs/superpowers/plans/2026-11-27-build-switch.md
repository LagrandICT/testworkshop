# Mid-session build switch: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a second build profile `build2` (S1, M4, D3 and M1 fixed; new regression R1 plus B1, B2 and B8 on) with tests, matrices, `verify-dist` and an answer key that covers both builds.

**Architecture:** `bugs/active-build2.yaml` next to `bugs/active.yaml`; `resolveActive('build2')` reads it. R1 is a new registry bug with its own compile-time flag `__BUG_R1__`, written in M1's pattern for Trui Heide. The matrices and `verify-dist` treat `build2` like `start`. `npm run sleutel` reads both builds and writes one key with per-build columns.

**Tech Stack:** as step B.

**Spec:** `docs/superpowers/specs/2026-11-27-build-switch-design.md` (approved by Martijn, 2026-11-27). Builds on branch `step-b` after its final review.

## Global Constraints

- Never run `npm run build`, `npm run sleutel` or any build without `OUT_DIR`. `dist/`, `out/build.json` and `out/antwoordsleutel.md` hold the live release `05bb65`. Build 2 is built into `dist-build2` only by the new script, and the key is generated only after Martijn says so.
- Build 1 = `bugs/active.yaml` (S1 S2 M1 M2 M3 M4 D1 D2 D3), unchanged. Build 2 = S2 M2 M3 D1 D2 R1 B1 B2 B8.
- R1: Trui Heide only, XL not added, same pattern as M1. The catalogue keeps 48 variants, so M2's cap of 67 stays.
- R1's registry entry: `set: reserve`, Dutch text in M1's style. New Dutch copy is listed for Martijn's line-by-line read.
- PO answer, verbatim: "Goede vraag, die staat op de wensenlijst, maar niet voor deze release."
- No bug id, flag name or registry text in `src/` output; bugs read as ordinary mistakes; no `if (__BUG_X__) { ... }` block that folds to a bare `{...}`.
- Single-line code comments; docs in British English without em-dashes; Windows: `npx cross-env`.
- Run test commands one at a time; on a timeout in one matrix profile, rerun once and report both runs.

## Review Focus

1. **The key when build 2 is missing or stale** (no `dist-build2`, or its footer id differs from `out/build-dist-build2.json`): the script stops with a Dutch-free, clear error naming the folder and the build command. Test in Task 3.
2. **State carried over from build 1:** a `server:state` with `codeUsed: true` (WELKOM10 used in build 1) gets the discount again in build 2, and is refused in build 1. Test in Task 1.
3. **R1's reach:** in build 2, Trui Heide S, M, L and XXL, the other sweaters in XL, and Jas Fjord XL are all added normally. Only Trui Heide XL is silently not added. Test in Task 1.
4. **The fixed bugs really run in build 2:** the tests tagged `@S1`, `@M4`, `@D3` and `@M1` are not skipped in the `build2` profile, and the matrix asserts that they ran. Test in Task 2.
5. **`verify-dist` for build 2:** the `build2` bundle contains exactly the build 2 bugs, with no remnant of S1, M4, D3 or M1. Test in Task 2.

---

### Task 1: build 2 profile and regression R1

**Files:**
- Create: `bugs/active-build2.yaml`, `test/bugs/R1.test.ts`
- Modify: `scripts/flags.ts` (`BugId` gains `'R1'`; `resolveActive` accepts `'build2'`), `bugs/registry.yaml` (R1 entry), `src/bugs.d.ts` (`__BUG_R1__`), `src/server/sizes.ts` and `src/server/cart.ts` (R1), `scripts/verify-dist.ts` (`IMPLEMENTED` gains `R1`), `scripts/flags.test.ts`

**Interfaces:**
- Produces: `resolveActive('build2', registry, activeFile?, build2File = 'bugs/active-build2.yaml'): BugId[]`, and `export const BUILD_PROFILES = { start: 'bugs/active.yaml', build2: 'bugs/active-build2.yaml' } as const` in `flags.ts`.

- [ ] **Step 1: Write the failing tests.**
  - `scripts/flags.test.ts`: `resolves build2 to S2 M2 M3 D1 D2 R1 B1 B2 B8`.
  - `test/bugs/R1.test.ts`, with `it.skipIf` per profile as in `test/bugs/M1.test.ts`:
    - `silently drops Trui Heide XL` (R1 on): `addToCart` returns ok and the cart stays empty.
    - `adds Trui Heide S, M, L and XXL, Trui Mist XL and Jas Fjord XL` (R1 on, M1 off).
    - `adds Trui Heide XL` (R1 off).
  - In `test/bugs/B1.test.ts`, add `gives WELKOM10 again on a state from build 1 with the code used` (B1 on): seed `server:state` with `codeUsed: true`, then `applyCode('WELKOM10')` is ok and the discount is above 0. Add its mirror with B1 off: refused with `copy.codeUsed`.
- [ ] **Step 2:** Run `npx cross-env BUGS=R1 npx vitest run test/bugs/R1.test.ts scripts/flags.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** In `sizes.ts`, add a sweater size run with M1's typo pattern under `__BUG_R1__`, keyed on `trui-heide`. In `cart.ts`, the existing size-run guard applies when `__BUG_M1__ || __BUG_R1__`. Write the R1 registry entry (Dutch: title, category functioneel, severity middel, focus "Winkelmandje en prijzen", repro, expected, actual in M1's style) and `bugs/active-build2.yaml`.
- [ ] **Step 4:** Run `npx cross-env BUGS=build2 npx vitest run`, then `npm run test:matrix`. Expected: green.
- [ ] **Step 5:** Commit: `feat: add the build2 profile and regression R1`.

### Task 2: matrices and verify-dist know build 2

**Files:**
- Modify: `scripts/start-proof.ts` (proof check per profile), `scripts/test-matrix.ts`, `scripts/e2e-matrix.ts`, `scripts/verify-dist.ts`

**Interfaces:**
- Consumes: `BUILD_PROFILES` and `resolveActive` from Task 1.
- Produces: `profileProofProblems(ids: BugId[]): {id, message}[]`, the renamed `startProofProblems`, used for both profiles.

- [ ] **Step 1: Write the failing check.** Run `npm run test:matrix` and confirm that it has no `build2` run yet. Record this as the RED evidence: the matrix output names no `build2` profile.
- [ ] **Step 2: Implement.**
  - The unit and e2e matrices run each of `BUILD_PROFILES` the way they run `start` today. Each skips its own bugs' tags, checks proofs for its bugs, and reports per-bug proof counts.
  - For `build2`, also assert that at least one test tagged `@S1`, `@M4`, `@D3` and `@M1` ran and passed. This is Review Focus 4.
  - `verify-dist` builds `build2` and checks that its bundle contains exactly the build 2 bugs: the same differ/remnant checks as for single bugs, and no remnant of S1, M4, D3 or M1.
  - Throwaway builds (Martijn, 2026-11-27): every test and verification build goes into a subfolder of one git-ignored folder `.builds/`. That covers the unit matrix, the e2e matrix and its profiles, `verify-dist`, the default Playwright run and the subfolder test. Each script writes its `out/build-<name>.json` under `.builds/` too, and removes its own build folders when it ends, pass or fail. Only `dist/` and `dist-build2/` stay in the project root. Add `.builds/` to `.gitignore`. Check that `ls -d dist*` after a full matrix and verify run shows only `dist` (and `dist-build2` if built).
- [ ] **Step 3:** Run `npm run test:matrix`, `npm run e2e:matrix` and `npm run verify-dist`, one at a time. Expected: each exits 0 and names a `build2` profile with its counts.
- [ ] **Step 4:** Commit: `feat: run the matrices and verify-dist for build 2`.

### Task 3: answer key for two builds

**Files:**
- Modify: `scripts/sleutel.ts`, `scripts/baskets.ts`, `scripts/sleutel.test.ts`, `package.json` (script `build:build2`: `cross-env BUGS=build2 OUT_DIR=dist-build2 vite build`)

**Interfaces:**
- Consumes: `BUILD_PROFILES` from Task 1.
- Produces:
  - `generateKey(builds: { one: BuildInfo; two: BuildInfo }, artefacts: string, registry?): Promise<string>`.
  - `ExampleBasket` gains `codeUsed?: boolean`, passed to pricing for every column, and `droppedIf?: BugId`. With `droppedIf`, a build where that bug is active prices `kept` instead of `lines`, mirroring the existing `refusedUnless`.

- [ ] **Step 1: Write the failing tests** in `scripts/sleutel.test.ts`:
  - `labels S1, M4, D3 and M1 "opgelost in build 2" and R1, B1, B2 and B8 "nieuw in build 2"`.
  - `shows S2, M2, M3, D1 and D2 in both builds without a label`.
  - `leaves B3 to B7 out`.
  - `shows the build 1 and build 2 ids`.
  - `has a section Vragen aan de PO with "Goede vraag, die staat op de wensenlijst, maar niet voor deze release."`.
  - `prices "WELKOM10 op een tweede bestelling" with discount in build 2 and without in build 1`.
  - `prices "Trui Heide XL" as dropped in build 2 only`.
  - `prices B1 with D1 and M3 together in build 2`, with the amounts from `pricingFor`.
  - `stops when dist-build2 is missing or shows another id than out/build-dist-build2.json`. The error names the folder and `npm run build:build2`.
- [ ] **Step 2:** Run `npx vitest run scripts/sleutel.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** One key file. Per active bug: the details once, with "build 1: ja/nee" and "build 2: ja/nee" and the label. The basket tables get the columns juist, build 1 and build 2. `main()` reads `out/build.json` + `dist` and `out/build-dist-build2.json` + `dist-build2`, and checks both.
- [ ] **Step 4:** Run `npx vitest run scripts/sleutel.test.ts` and `npm run test:matrix`. Expected: green. Do NOT run `npm run sleutel` or `npm run build`.
- [ ] **Step 5:** Commit: `feat: write one answer key for build 1 and build 2`.

### Task 4: switch procedure and known artefact

**Files:**
- Modify: `README.md` (a section "Mid-session switch"), `docs/bekende-artefacten.md` (one Dutch bullet: orders and basket from build 1 stay after the switch and keep what build 1 did to them)

- [ ] **Step 1:** Write the README section:
  - Build 1 and the key as today.
  - Build 2 with `npm run build:build2`, then the key for both.
  - At the switch, copy `dist-build2/` contents over `/webshop/` without deleting the old `assets/`.
  - Then repeat the hosting check and confirm the footer shows the build 2 id.
  - Ask teams to note the footer id with each finding.
- [ ] **Step 2:** Write the Dutch bullet. List it in the report for Martijn.
- [ ] **Step 3:** Run `npx vitest run scripts/sleutel.test.ts`. Expected: green; the key includes `bekende-artefacten.md`.
- [ ] **Step 4:** Commit: `docs: describe the mid-session build switch`.

The release builds (`npm run build`, `npm run build:build2`, `npm run sleutel`) wait for Martijn.
