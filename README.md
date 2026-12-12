# Koninklijke Kampert Shop

A fictitious Dutch outdoor webshop for a manual test championship. The shop contains seeded bugs that are switched on or off at build time. Step A is a static build (a fake server in the browser's `localStorage`); step B puts the same fake server behind MSW handlers under `/webshop/api/*`.

## Step B: network layer

- The shop calls `fetch` on `api/*` relative to the page; a service worker (MSW) answers in the page, so the calls show up in the browser's Network tab and can be copied as fetch and replayed from the console (B7 is found that way).
- A service worker needs https or localhost. The host is https, so this holds there; opening `dist/` from a file or plain http on another host does not work.
- A failed call shows a Dutch notice in the shop.

## Requirements

Node.js and npm. Install once with `npm install`; the e2e tests also need a Playwright browser (`npx playwright install chromium`). On Windows use PowerShell: there is no inline `VAR=x command`, so use `npx cross-env`.

## Bug sets

- The bugs live in `bugs/registry.yaml` (text, steps to reproduce, expected and actual behaviour); the active set lives in `bugs/active.yaml`.
- The start set has 10 bugs: S1, S2, M1, M2, M3, M4, D1, D2, D3, P1.
- The reserve set has 12 bugs: B1 to B8, R1 and P2 to P4. B7 (price taken from the client) needs the network layer of step B: the shop posts the unit prices and the fake server can be switched to trust them.
- M2 caps the quantity at 67, whatever the size of the catalogue.
- Build 2 (`bugs/active-build2.yaml`) has 10 bugs: S2, M2, M3, D1, D2, R1, B1, B2, B8 and P2. S1, M4, D3, M1 and P1 are fixed in it.
- P1 to P4 are the browsing bugs (repeated product on every page, sorting on the price text, the label lost on page 2, the wrong product count); their PO wishes are under "Producten zoeken en bladeren" in `docs/po-wensen.md`.

## The shop

- The catalogue has 38 products on pages of 10, with a label filter (Nieuw, Populair), a category filter and four sort orders, all kept in the address.
- Page 99 (`#/?pagina=99`, with any filter or sort) is an easter egg showing a codeword. It is not a bug; the key has a section "Easter egg", and `verify-dist` fails when any built file contains the codeword.
- The shop has a blog (`#/blog`) and a contact page (`#/contact`).

## Build with a profile

```
npx cross-env BUGS=start npm run build
```

`BUGS` is `start` (the default for a build), `none` (a correct shop), `all`, or a comma-separated list of ids (`BUGS=S1,M3`). The build writes `dist/` and `out/build.json` with the build id and the active bugs. A build into another folder (`OUT_DIR`, as the e2e runs and `verify-dist` do) writes `out/build-<folder>.json` instead, so it never touches the release's `out/build.json`. Vitest reads `BUGS` too, but defaults to `none`.

## Switch a bug

Edit `bugs/active.yaml` (a list of bug ids), then build again with the `start` profile. Fill in any placeholder fields of a reserve bug in `bugs/registry.yaml` before you switch it on; the answer key is generated from that file.

## Generate the answer key

```
npm run sleutel
```

This writes `out/antwoordsleutel.md` (Dutch, for the jury only) from the registry and the last build. It lists the active bugs and the build id, which must match the id in the footer of the shop. It reads that footer id from `dist/` and stops with an error when it differs from `out/build.json`.

## Tests and verification

- `npm test`: unit tests (default profile `none`).
- `npm run test:matrix`: runs the unit tests per bug and for the `start` and `build2` profiles.
- `npm run e2e`: the full Playwright suite against a build with no bugs.
- `npm run e2e:matrix`: runs Playwright per profile. Every profile builds into its own `.builds/e2e-<profile>` directory, removed when the run ends, and uses its own port. Each run has a 10-minute `globalTimeout`.
  - `none`, `start` and `build2`: the full suite (the tests that an active bug legitimately breaks are skipped; for `build2`, tests tagged `@S1`, `@M4`, `@D3`, `@M1` and `@P1` must run and pass).
  - Per UI-bug profile: only the `@smoke` tests plus that bug's `e2e/bugs/<id>.spec.ts`.
- `npm run verify-dist`: builds each profile and checks that the bundle contains exactly the active bugs, that a build without bugs contains none, and that no built file contains the easter egg codeword.

Throwaway builds go into the git-ignored `.builds/` folder; only `dist/` and `dist-build2/` are release builds.

Run these one at a time, not in parallel: they share ports and build directories.

### Conventions for bug tests

- A bug spec lives in `e2e/bugs/<id>.spec.ts`. Its test titles never contain `@<id>`.
- A test that a bug legitimately breaks is tagged `@<id>` in its title, so it is skipped in that bug's profile.
- Every start bug needs a proof file: a unit test in `test/bugs/<id>.test.ts` or an e2e spec. UI start bugs (S1, S2, M4) need an e2e spec. The matrix fails if a proof is missing or did not run.

## Release

```
npm run test:matrix && npm run e2e && npm run e2e:matrix && npm run verify-dist && npm run build && npm run build:build2 && npm run sleutel
```

Run `verify-dist` and the matrices before the final `npm run build`, since they build other profiles. The final builds must use their own profiles (`npm run build` the start profile, `npm run build:build2` the build 2 profile), so that `dist/`, `dist-build2/` and `out/antwoordsleutel.md` belong together.

## Upload

Upload the contents of `dist/` (not the folder itself) to `/webshop/` on the Apache host. The shop uses hash routing and a relative base, so no rewrite rules are needed.

## Hosting check

1. Open `/webshop/`: the shop loads.
2. Go to `/webshop/#/mandje` and refresh: the basket page stays.
3. Compare the build id in the footer with the id listed under "Build 1" in `out/antwoordsleutel.md`: they match.

## Mid-session switch

The championship starts with build 1 and switches to build 2 during the session. Build 1 is `bugs/active.yaml` (the start set); build 2 is the `build2` profile.

1. In the session briefing, before build 1 goes live, ask the teams to note the build id shown in the footer with every finding, so a finding can be matched to build 1 or build 2.
2. Release order: `npm run build` (build 1: `dist/` and `out/build.json`), then `npm run build:build2` (build 2: `dist-build2/` and `out/build-dist-build2.json`), then `npm run sleutel`. The key reads both builds and stops if either is missing, stale or built from another profile; it lists both.
3. Upload `dist/` to `/webshop/` as described above, and run the hosting check.
4. At the switch, copy the contents of `dist-build2/` over `/webshop/` and do not delete the old `assets/`: browsers that still have the old page open keep working.
5. Repeat the hosting check and confirm that the footer shows the id listed under "Build 2" in `out/antwoordsleutel.md`.

## Documents

- `docs/po-wensen.md`: the Product Owner's wishes (Dutch), the reference for "is this a bug?".
- `docs/bekende-artefacten.md`: known artefacts that are not bugs.
- `docs/superpowers/specs/2026-11-25-webshop-design.md`: the design.
