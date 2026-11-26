# Testkampioenschap webshop: design

Date: 2026-11-25. Owner: Martijn (Quality at Speed). Status: draft, awaiting builder check and approval.

## 1. Intent and why

Quality at Speed runs a test championship at Rotaform in February or March 2027. About 50 people in 5 to 8 teams get three hours to test one application by hand, talk to a product owner (PO) about his wishes, file bug reports, write a test report and present it. A jury (Pascal Dufour, Martijn Lagrand, Bart Schadenberg) scores every team with the TestNet NK Software Testen form: focus on the PO's areas 15, bug reports 10, test report 35, correctness of the report 10, non-functional testing 20, communication 10.

This project builds the application they test: a small, fictitious webshop with a fake backend, a simulated order flow and a simulated bank, seeded with a deliberate, switchable set of bugs. It also produces the material the jury and the PO need to score fairly: the PO's wish list and an answer key that always matches the deployed build.

The participants are mainly developers: test-minded, not trained testers. The level leans towards challenging so they learn something. The core lesson is **check your assumptions**: several bugs look like plausible intended behaviour and only show up when you add things up, test boundaries or ask the PO what he wants.

## 2. Goals, non-goals, anti-goals

**Goals**
- A shop a team can test end to end in three hours: catalogue, product page, basket, discount code, delivery details, payment, confirmation, order history.
- Every team, and every laptop, works in isolation: no shared state, nobody can break the shop for others.
- A small start set of bugs (9), a reserve set (7 in step A, B7 follows after step B) Martijn can switch on after his own test run, and nothing else wrong.
- Bugs span functional and non-functional areas, so the 20 non-functional points can be earned.
- Developers can use their browser tools as a legitimate test instrument (fully so after step B).
- Jury material that makes scoring in one hour consistent across three jurors.

**Non-goals**
- A real backend, real services, accounts or login, real payments.
- An English version. The shop and all participant material are Dutch.
- Shared team state, scoring software, the rules of the day, the PO briefing on how to play the role. These are separate QAS deliverables.
- Rotaform's house style or logo; the name is a nod, the look is the shop's own.

**Anti-goals** (failure even if it technically works)
- A *bevindingenparadijs*: so many bugs that finding them stops being a skill. Martijn wants to stay conservative.
- Accidental bugs: any deviation not in the answer key. The jury cannot score what it does not know about.
- Bugs that can be read from the shipped code: no hints, comments, flag names or reserve code in the bundle.
- A shop that looks like a real company's site or could pass for a real webshop.

## 3. Constraints

- **Hosting:** `https://la-grand.eu/webshop/`, a static folder next to Martijn's own site on Apache, uploaded by FTP. No server-side code. The site's root `.htaccess` sends unknown paths to the main site's `index.html`, so deep links under `/webshop/` must not depend on it (see 6.1).
- **Timeline:** the event is February or March 2027. Step A first, then Martijn's own test run, then step B, before the event.
- **Exposure:** the shop may go online early; nobody gets the address until Martijn gives it. Still: `noindex`, no PO or juror names anywhere in the deployed build. The shop name nods to the client (see 5.1); Martijn accepted that on 2026-11-25.
- **Language and copy:** all shop copy and the PO wish list are Dutch. Martijn checks every Dutch sentence line by line; flag the copy for that review rather than treating it as done.
- **Project rules:** this is Martijn's own repo (`Owner: own`). Comments in code and config are single-line. Docs in British English, no em-dashes.

## 4. Approaches

Three ways were considered.

- **A. Vite + React + TypeScript, fake backend as an in-browser module.** Same stack as la-grand.eu; Vite removes disabled bugs at build time. Downside: the network tab shows no traffic.
- **B. As A, with the fake backend behind Mock Service Worker (MSW).** The shop makes real `fetch` calls (`POST /webshop/api/bestelling`) that developers can inspect and replay in their browser tools. Still fully static. Downside: more build work, needs https or localhost.
- **C. Plain HTML and JavaScript without a build step.** Rejected: without a build step the reserve bugs cannot be removed from the shipped code, and developers would read them.

**Chosen (Martijn, 2026-11-25): A, then B.** Step A is built so that B needs no rework: the UI talks only to an async API layer with simulated latency, and all business logic and most bugs live in the fake backend behind it. Step B swaps the wiring of that layer to `fetch` + MSW; screens and bugs do not change. B is a fixed second step, due after Martijn's test run and before the event, because the reserve bug B7 and the network-tab experience depend on it.

## 5. The shop

### 5.1 Concept and catalogue

A fictitious Dutch webshop for outdoor clothing and camping gear, called **Koninklijke Kampert Shop** (Martijn, 2026-11-25; the client name appears only on this one page): a wink to the client, Koninklijke Kampert en Helm Rotaform, and to the camping theme. Its look is its own, not Rotaform's.

- About 20 products in four categories: Jassen, Truien en shirts, Kamperen, Accessoires.
- Clothing has sizes S, M, L, XL, XXL; gear has no variants.
- Prices include 21% BTW and use realistic cents (19,99; 24,95; 129,00) so rounding matters.
- Stock is 150 for nearly every variant, so the quantity cap (M2) is visible; two variants have low stock (2 and 3) for B4.
- Images are simple generated SVG illustrations, no photos with licence questions.
- Search over product names and descriptions.

### 5.2 Route

```
Catalogus → Product → Winkelmandje (+ kortingscode) → Bezorging → Overzicht en betalen
   → Gesimuleerde bank (gelukt / mislukt / geannuleerd / time-out) → Bevestiging → Mijn bestellingen
```

- **Bezorging:** name, street and number, postcode, city, email, delivery day.
- **Gesimuleerde bank:** a separate-looking page in a neutral "bank" style, with four buttons: Betaling gelukt, Betaling mislukt, Annuleren, and Geen reactie (time-out). Time-out: the shop waits 20 seconds, then shows the payment as failed and keeps the basket.
- **Mijn bestellingen:** status advances on timestamps, so it moves even when the tab was closed: Betaald → In behandeling after 1 minute → Verzonden after 3 → Bezorgd after 6.
- **Footer:** a build ID (see 6.3) and a "Shop opnieuw beginnen" link that clears all local data after confirmation, so teams can reproduce a bug from a clean state.

### 5.3 Correct behaviour

The shop with all bugs off must behave exactly like this. Every bug in section 7 is defined as a deviation from it.

**Price calculation, in this order**
1. *Subtotal* = sum over lines of unit price × quantity.
2. *Discount:* code `WELKOM10` gives 10% off the subtotal, rounded to the cent (half up). One code per order; usable once per browser. It is the only promotion in the shop.
3. *Goods total* = subtotal − discount.
4. *Shipping:* €4,95 if the goods total is below €50,00; free from €50,00.
5. *Total* = goods total + shipping.
6. *BTW shown* = total × 21/121, rounded once over the total.

Every amount is shown the same on the basket, the overview, the bank page, the confirmation and the order history. Line totals add up to the subtotal.

**Quantities:** whole numbers from 1 to 99 per line, and never more than stock. A value outside that range is refused with a visible Dutch message ("Je kunt maximaal 99 stuks bestellen", "Nog 3 op voorraad"). The header badge shows the number of units.

**Postcode:** four digits not starting with 0, optional space, two letters, case-insensitive, not SA, SD or SS; stored as `1234 AB`.

**Delivery day:** Saturday is a delivery day; no cut-off time; public holidays are ignored. A Friday order can be delivered on Saturday, a Saturday order earliest on Monday. *(My call.)*

**Order lifecycle** *(my calls)*
- Going to the bank creates an order with status Wacht op betaling.
- Gelukt → Betaald, basket emptied, stock lowered, `WELKOM10` used up. Only Betaald orders advance through the timed statuses.
- Mislukt or time-out → status Betaling mislukt, friendly Dutch message, basket kept, code not used up. Retrying from the basket creates a new order; the failed one stays in the history.
- Geannuleerd → status Geannuleerd, kept in the history, items back in the basket, code not used up.
- Stock is per browser. A sold-out variant shows "Uitverkocht" and cannot be added; "Shop opnieuw beginnen" restores stock.
- The back button after a payment never creates a second order or payment.

**Non-functional baseline:** usable from 320 px wide; every form field labelled; the whole route operable by keyboard with visible focus; search answers within 300 ms; error messages contain no technical details.

## 6. How bugs are built in and out

### 6.1 Stack and hosting (builder's calls)

- Vite + React + TypeScript, like la-grand.eu.
- **Hash routing** (`/webshop/#/mandje`), so a refresh on any page works without touching the site's `.htaccess`. Relative asset base, so the same build also runs from a local static server.
- `<meta name="robots" content="noindex">` and a `robots.txt` disallow in the folder.
- No source maps in the production build; standard minification.
- **Reading the bundle (Martijn, 2026-11-25):** allowed, but the rules discourage it; the aim is to find bugs through the user interface, and a finding counts only when shown in the shop. Every active bug is therefore written as an ordinary-looking mistake: no telltale literals or strings standing alone in the code (no bare `67`, no stack-trace text as one readable string, no check on one product id), so reading code is a slow detour. The repository stays private and is never linked from the shop.
- Data lives in `localStorage`, split into keys for the fake server (`server:*`) and for the shop UI (`shop:*`), so the rules of the day can say which is fair game (see 8.4).

### 6.2 Bug registry and build profiles

- `bugs/registry.yaml`, outside `src/`, read only by the build and the answer-key generator. Per bug: id, set (start/reserve), title, category, severity, focus area, PO wish it relies on, reproduction steps, expected vs actual, and *markers*: strings or code shapes that exist only when the bug is on.
- `bugs/active.yaml` lists the ids switched on. Default: the start set.
- The Vite config turns each bug into a compile-time constant (`define`), replaced by a literal `true` or `false`. Code reads `if (BUG_M2) { ... }`; with `false` the minifier drops the branch. There is no runtime lookup object and no list of bugs in the bundle.
- Switching a reserve bug on is: edit `active.yaml`, run the build, upload. About a minute.

### 6.3 Build ID and answer key

- Every build gets a short random build ID, shown in the footer.
- `npm run sleutel` (or part of the build) writes `out/antwoordsleutel.md` in Dutch: the build ID, the active bugs with all registry fields, a table of example baskets and the list of known artefacts (8.4). The key never enters `dist/`.
- **Example baskets** *(my call; Martijn may add his own):* about eight fixed baskets chosen so each pricing bug shows, alone and combined (for instance D1 with M3, D2 with D1). For each: the correct amounts and the amounts this build shows with all active bugs combined.
- The "this build" amounts are computed from the same pricing source compiled with the same constants as the bundle (for example by bundling that module for Node with the same `define`), so the key cannot drift from the shop. A runtime flags parameter inside the shipped code is not allowed, because it would leave inactive bug code in the bundle.

### 6.4 Verification

- **All bugs off = the correct shop.** Unit tests on the fake backend and pricing cover section 5.3. Playwright end-to-end tests run against the built `dist/` for the full route, plus an axe accessibility scan and a 320 px viewport run, all green.
- **Each bug on = exactly its deviation.** Per bug, a test that fails with the bug off and passes with it on, and the rest of the suite stays green except tests the registry names as affected.
- **Nothing leaks.** A `verify-dist` script builds twice. In the all-off build, no marker of any bug may appear; in the start-profile build, the markers of active bugs must appear and those of reserve bugs must not. The second half proves the check can fail.
- **Hosting check:** after upload, open `/webshop/`, refresh on a deep link, and confirm the build ID matches the key.

## 7. The bugs

Severity and focus area per bug go in the registry; examples below use invented prices.

### 7.1 Start set (9)

**Low-hanging fruit**
- **S1 Technical error on failed payment.** "Betaling mislukt" shows a raw stack trace with internal-looking names (gateway class, host, merchant id) instead of the friendly message. Non-functional (security, information leak).
- **S2 Checkout button off-screen on narrow screens.** Below 400 px the "Afrekenen" button in the basket falls outside the visible area and cannot be reached. Non-functional (responsive).

**Targeted search**
- **M1 One product cannot go into the basket.** One specific jacket in size XL: the button shows the normal "Toegevoegd" confirmation, but no line appears. All other sizes and products work.
- **M2 Silent cap at 67.** The PO wants a maximum of 99 per product. The shop stops at 67: typing 68 to 99 silently becomes 67, the plus button stops at 67, no message. Above 99 the shop behaves as 67, not as the correct refusal.
- **M3 Free shipping on the amount before discount.** The threshold uses the subtotal instead of the goods total. Example: subtotal €52,00, `WELKOM10` → goods total €46,80; correct shipping €4,95, shop charges €0,00.
- **M4 Pay button not operable by keyboard.** On "Overzicht en betalen" the pay button cannot be reached with Tab or activated with Enter; the rest of the route stays keyboard-operable. Non-functional (accessibility).

**Deeply hidden**
- **D1 From 4 units, the cheapest unit is free.** Once the basket holds 4 or more units in total, across all lines, the subtotal drops by the price of one unit of the cheapest product. Exactly one unit, however many units: 4 units are charged as 3, 5 as 4, 6 as 5. There is no discount line or label; line totals stay correct, so the lines no longer add up to the subtotal. The lower amount flows through consistently (discount, shipping threshold, bank, confirmation, history). Examples: €20 + €30 + €40 = €90 correct; add €10 → shop €90, correct €100. Two × €25 + two × €15 → shop €65, correct €80. *My call, for Martijn to correct:* no label at all, so it is subtle; it looks like a promotion only to someone who assumes one, and the PO wish list says `WELKOM10` is the only promotion.
- **D2 Negative quantities.** The quantity field accepts whole numbers down to −99. A negative line has a negative line total and lowers the subtotal; checkout is possible while the total is above €0,00. Functional and non-functional (security: paying less). Interaction with D1: only positive lines count towards the 4 units and the cheapest product. Interaction with M2: the cap applies to positive values only.
- **D3 Cancelled payment becomes paid.** After "Annuleren" at the bank the shop correctly shows "Betaling geannuleerd", but the order is stored as Betaald: after a refresh or in Mijn bestellingen it is Betaald and advances to Verzonden. The basket is still emptied.

Non-functional in the start set: S1, S2, M4, D2.

**Edge cases within the start set** *(my calls)*
- S1 shows only on "Betaling mislukt"; the time-out path keeps the friendly message.
- M1: the header badge does not go up either; the only sign is the misleading confirmation.
- D2: "total above €0,00" includes shipping. `WELKOM10` gives no discount when the subtotal is zero or negative. The header badge sums all quantities, negatives included.

### 7.2 Reserve set (7 in step A: B1 to B6 and B8; B7 follows after step B)

- **B1 Discount code usable twice.** `WELKOM10` works again on a second order in the same browser.
- **B2 Sunday delivery.** Sundays can be picked as delivery day.
- **B3 BTW rounded per line.** BTW is rounded per line and summed, so for some baskets it differs a cent from 21/121 of the total.
- **B4 Stock exceeded.** A variant with stock 2 accepts quantity 5 and the order goes through.
- **B5 Double order via back button.** Back from the confirmation returns to the bank step and a second payment creates a second order.
- **B6 Slow search.** Search terms containing "tent" take about 8 seconds. Non-functional (performance).
- **B7 Price taken from the client (not in step A; follows after step B).** Step A: checkout trusts the unit price stored in the shop's own basket data (`shop:*`). Step B: `POST /webshop/api/bestelling` carries the price and the fake server trusts it. Non-functional (security). Best switched on after step B.
- **B8 Postcode validation.** "0123 AB" is accepted; "1234ab" is refused.

Interactions between reserve bugs and the start set go in the registry when a reserve bug is first switched on; the answer key must then state the combined expected amounts.

## 8. Deliverables

1. **The shop:** `dist/` ready to upload as `/webshop/`, built with the active profile.
2. **`docs/po-wensen.md` (Dutch):** the PO's focus areas and wish list, the reference for "is this a bug?". Proposed focus areas: Winkelmandje en prijzen; Afrekenen en betalen; Mobiel gebruik en toegankelijkheid. It must state, among others: maximum 99 per product, shipping is free from €50 after discount, `WELKOM10` is the only promotion and gives 10% once per customer, delivery Monday to Saturday, cancelled payments put the items back, the shop must work on a phone and by keyboard. Three start-set bugs (M2, M3, D1) only exist relative to this list.
3. **`out/antwoordsleutel.md` (Dutch, generated):** see 6.3. For the jury only.
4. **Known artefacts, not bugs** (in the answer key and as input for the rules): the fake server's data is editable in browser storage (`server:*`); data is per browser, so two laptops of one team do not share orders; the simulated latency; the bank page being part of the same site.
5. **README:** how to build with a profile, switch a bug, generate the key, verify, and upload.

## 9. Step B (after Martijn's test run)

- Same fake backend, now behind MSW handlers under `/webshop/api/*`; the API layer uses `fetch`.
- The service worker's scope is `/webshop/`.
- **Risk to settle in B:** after a hard reload (Ctrl+Shift+R) the page is not controlled by the service worker, so API calls would hit Apache and fail. Developers will do this. The builder must detect an uncontrolled page and recover (for example a single controlled reload) and add a test for it.
- Acceptance: the network tab shows the API calls, hard reload works, all tests from 6.4 stay green against the B build.

## 10. Left to the builder

- Shop name proposals, product names, descriptions, SVG style, visual design (clean, plausible, clearly not a real brand).
- Component structure, state management, test tooling details within 6.4.
- Exact marker strategy for `verify-dist`, as long as the check can be shown to fail.
- Exact Dutch copy, flagged for Martijn's line-by-line review.
