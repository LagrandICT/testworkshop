# Mid-session build switch: design

Status: approved by Martijn, 2026-11-27. Follows step B (`2026-11-27-webshop-step-b.md`) and extends `2026-11-25-webshop-design.md`.

## Intent

Halfway through the real championship session the shop is replaced by a new software build. Teams are not told. They should discover that some bugs are gone (a person may hint or ask), and then find the new ones. This rewards both retesting and fresh exploration, and it mirrors a real release in the middle of a test cycle (Martijn, 2026-11-27).

## Goals

- A second build profile, `build2`, that differs from the start set by exactly the bugs below.
- An answer key that tells the jury, per finding, whether it exists in build 1, in build 2 or both, labelled "opgelost in build 2" or "nieuw in build 2", with example amounts per build.
- A README procedure for the switch.

## Non-goals and anti-goals

- No release notes for participants, and no in-shop announcement. A visible change of the build id in the footer is fine (Martijn agreed to keep the id).
- No second URL: a different address would give the surprise away.
- Not: a switch that loses or corrupts a team's basket or orders. Data from build 1 stays usable in build 2.

## The two builds (Martijn, 2026-11-27)

| Bug | Build 1 (start) | Build 2 |
|---|---|---|
| S1 technical error on a failed payment | on | fixed |
| M4 Betalen not reachable by keyboard | on | fixed |
| D3 cancelled payment saved as paid | on | fixed |
| M1 Jas Fjord XL not added | on | fixed |
| R1 XL of one sweater not added (new regression) | off | on |
| B1 WELKOM10 usable twice | off | on |
| B2 Sunday delivery selectable | off | on |
| B8 postcode check | off | on |
| S2, M2, M3, D1, D2 | on | on |

Rationale: the payment module gets the highest priority, which is realistic. S2 stays because it is unknown whether teams test on a narrow screen. B1 is the showpiece for retesting: a team that used WELKOM10 in build 1 finds it works again.

## Approaches

1. **Chosen: two active lists, one new bug, a two-build key.** `bugs/active.yaml` stays build 1; a new `bugs/active-build2.yaml` lists build 2. `BUGS=build2` resolves it. R1 is a new registry entry with its own flag, so the key can show it apart from M1.
2. Rejected: a second URL for build 2. It gives the surprise away.
3. Rejected: rework M1 into "moved XL" under one id. The key could not show "M1 fixed" and "R1 new" separately.

## Design

- **Profiles:** `resolveActive` accepts `build2`, read from `bugs/active-build2.yaml`. `verify-dist` and the matrices gain a `build2` profile, run in the same way as `start`.
- **R1:** registry entry with `set: reserve` (see below) and Dutch text in the style of M1. The product is Trui Heide (Martijn, 2026-11-27). The code follows M1's pattern for a sweater size run, written as an ordinary mistake, and has a unit proof in `test/bugs/R1.test.ts`. M2's cap depends on the number of variants (48); R1 must not change the variant count, or M2's registry text and tests must follow.
- **Answer key:** `npm run sleutel` takes both builds. Per bug it shows build 1 and build 2 columns and the label. The example baskets show the amounts per build. B1 with D1 and M3 needs its combined expected amounts stated (spec §7.2). Two footer build ids, both checked against their `dist`.
- **Data across the switch:** the server state keeps `version: 1`, so build 2 reads build 1's data. Known artefact for the jury: an order placed in build 1 keeps what build 1 did to it (for example D3's cancelled-but-paid order).
- **Release procedure (README):** build 1 as today. Build 2 with `BUGS=build2` into its own out dir. Generate the key for both. Halfway: copy build 2's files over `/webshop/`. Teams see it after a refresh; the footer id tells the jury which build a finding was made on, so a finding report should include the id.
- **PO question, separate from the switch:** "Mijn bestellingen" shows no products. Leave the shop as is and add a fixed PO answer to the jury notes; the wording is Martijn's.

## Settled after the builder check (Claude's calls, for Martijn to check)

- **Membership:** `bugs/active-build2.yaml` is the source of truth for build 2, as `active.yaml` is for build 1. `set` keeps its meaning (start or reserve). R1 gets `set: reserve`, since it is switched on only in build 2. This replaces the "set value or field" option above. B3 to B7 stay reserve and are in neither build.
- **Proofs and matrices:** every build 2 bug needs a proof (unit test or e2e spec), as start bugs do. The `build2` profile runs the full suite with the build 2 bugs' tagged tests skipped. The fixed bugs (S1, M4, D3, M1) need no extra test: their `@<id>`-tagged tests run unskipped in `build2`, which proves them fixed.
- **B1 across the switch:** already works as intended. The server keeps `codeUsed` from build 1, and with B1 on the check `state.codeUsed && !__BUG_B1__` (cart.ts:75) and the discount condition (pricing.ts:24) ignore it. The state version stays 1.
- **Amounts:** the key derives every amount from the pricing code per build, as today. The example baskets gain rows for build 2: WELKOM10 on a second order, a Sunday date, a lowercase postcode, Trui Heide in XL, and B1 combined with D1 and M3.
- **R1:** the same pattern as M1, for Trui Heide only, in `sizes.ts`. M2's cap of 67 stays: the catalogue still defines 48 variants.
- **Build ids and folders:** random per build, as today. Build 2 goes into `dist-build2` and writes `out/build-dist-build2.json`. The key reads both, checks each footer id against its folder, and stops when either one is stale.
- **Key layout:** one file. Per active bug: the detail once, with "build 1", "build 2" and the label. B3 to B7 are left out, because they are in neither build.
- **Switch procedure:** copy build 2 over `/webshop/` without deleting the old `assets/`. An open tab keeps working on build 1 until it refreshes, and the hashed file names keep the builds apart. After the copy, Martijn repeats the hosting check and confirms the footer shows the build 2 id. Server cache settings are out of scope.
- **PO answer:** a "Vragen aan de PO" section in the key: "Goede vraag, die staat op de wensenlijst, maar niet voor deze release." (Martijn, 2026-11-27).

## Left to the builder

- The exact file layout of the two-build key, within the columns above.
- Dutch copy for R1 and the new artefact, flagged for Martijn's line-by-line read.
