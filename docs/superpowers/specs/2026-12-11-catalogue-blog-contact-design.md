# Catalogue pages, blog, contact and an easter egg: design

Status: approved by Martijn, 2026-12-11. Extends `2026-11-25-webshop-design.md` and `2026-11-27-build-switch-design.md`.

## Intent and why

The championship has drawn good reactions, and Rotaform asked for more products. Martijn adds pagination, sorting and "Nieuw"/"Populair" filters on top, because a longer catalogue gives teams a new area to test and room for bugs that only show when you compare pages and orders. A blog page and a contact page make the shop feel more like a real shop (Rotaform agreed to a blog on "Kamperen aan de Oostveense plassen"). An easter egg on page 99 rewards teams that test boundaries by editing the URL.

## Goals

- 38 products (Martijn, 2026-12-12), 10 per page (Martijn, 2026-12-12), with page navigation.
- A sort menu: standaard, prijs oplopend, prijs aflopend, naam A-Z.
- Labels instead of a single badge: a product can be "nieuw", "populair", both or neither; "Nieuw" and "Populair" become filters.
- A blog with one post, "Kamperen aan de Oostveense plassen", in both builds.
- A contact page with a form that posts to the fake server, in both builds, with no seeded bug.
- An easter egg on `pagina=99`, in both builds.
- New seeded bugs, split over the builds as below.
- `docs/po-wensen.md` gains rules for pages, sorting and filters, so the jury can judge reports.

## Non-goals and anti-goals

- No dates, ratings or sales figures behind "nieuw" and "populair": a label is a flag on the product. Whether "nieuw" is really new is not testable and not a finding (Martijn).
- No more than one blog post now. Later posts get their own titles.
- No seeded bug on the contact page.
- Not: a pagination bug that only shows for some filter combinations by accident. Its behaviour must be the same rule everywhere (see P1).
- Not: an easter egg that looks like sloppy error handling. Every other page out of range gets a proper message.

## The bugs and the builds (Martijn, 2026-12-11)

| Bug | Build 1 | Build 2 | Set |
|---|---|---|---|
| P1 pagination: a product twice, the last one missing | on | fixed | start |
| P2 price sorted as text | off | on | reserve |
| P3 filter lost on page 2 | off | off | reserve |
| P4 product count ignores the filter | off | off | reserve |

P1 fixed in build 2 lets teams that reported it retest the fix, as with S1, M1, M4 and D3. P2 gives the sort menu a new bug after the switch. P3 and P4 are kept in reserve like B3 to B7. The ids are Claude's call.

### P1: a product twice, the last one missing

Behaviour (Martijn, 2026-12-11): whenever a list spans more than one page, every page boundary shows one product twice (bottom of one page, top of the next) and the last product of the current order never appears on any page. Which product is missing therefore follows the sort and filter: with prijs oplopend the most expensive one, with prijs aflopend the cheapest, with Populair the last popular product. Every product can be found in some order, never in all of them. A list that fits on one page is correct.

A plain shift of one place loses nothing when the last page is not full, so the builder writes the bug so that the behaviour above holds for every combination of category, label and sort, and proves that with a test over all combinations. The code reads as an ordinary off-by-one mistake. The bug lives in the fake server, so the duplicate is visible in the response in the Network tab.

The product count and "Pagina X van Y" stay correct under P1; only the slicing is wrong (Claude's call, for Martijn to check). With one duplicate per boundary, P pages show at most 9P+1 different products, so the rule holds only for N ≤ 9P+2, where P = ceil(N/10): sizes 30, 39 and 40 break it (Martijn, 2026-12-12). The product counts and label assignments avoid those sizes for every category and label combination, and the all-combinations test guards against them.

### P2: price sorted as text

With prijs oplopend or aflopend the server sorts on the formatted price ("€ 9,95") instead of the amount, so € 9,95 comes after € 89,00. Standaard and naam A-Z are correct.

### P3 and P4 (reserve)

- P3: the page links drop the label from the URL, so going to page 2 of "Nieuw" shows page 2 of all products and the Nieuw button is no longer selected. The bug lives in the browser, with an e2e proof (Claude's call).
- P4: the count above the list ("38 producten") is the count without the label filter.

Both get registry entries with Dutch text and proofs, as the other reserve bugs have.

## Approaches

1. **Chosen: the fake server pages, sorts and filters** (Martijn, 2026-12-11). `GET producten` takes `categorie`, `label`, `sortering` and `pagina` and returns one page plus the total and page count. This fits the shop: categories are already filtered server-side, other bugs live in the server, and a team that opens the Network tab sees P1 in the response itself.
2. Rejected: the browser pages a full list. Simpler, but the Network tab would show a correct full list, and it breaks with how the rest of the shop works.

## Design

### Catalogue

- **Products:** about 20 new products in the current categories and naming style ("Kompas Koers"), each with details (features, specs, reviews) like the existing ones. Names are placeholders until Martijn's list of Rotaform names arrives; renaming then means updating repros in `bugs/registry.yaml` and the tests again.
- **Labels:** `badge?: Badge` becomes `labels: Label[]` (`'nieuw' | 'populair'`). The card shows each label as a sticker. Enough products carry each label that "Nieuw" and "Populair" each span two pages, so P1 shows within a label filter too.
- **Filters:** the category row stays; a second row holds Nieuw and Populair. A category and a label combine.
- **Sorting:** a select with standaard (catalogue order), prijs oplopend, prijs aflopend, naam A-Z (Dutch collation).
- **Pages:** 10 per page (Martijn, 2026-12-12). Navigation shows Vorige, the page numbers, Volgende and "Pagina 2 van 4". Changing the filter or sort goes back to page 1.
- **URL:** filter, sort and page live in the query string next to `categorie`, so a team can paste a link into a report.
- **Out of range:** page 0, a negative or non-numeric page, or a page beyond the last (except 99) shows "Deze pagina bestaat niet" with a link to page 1.
- **M2:** its cap follows the variant count (now 48). New sized products change it; update the M2 registry entry and its tests to the new number.
- **Stored state:** data saved by an earlier build has no stock for the new products; the server fills missing stock from `initialStock()`, so an old browser state keeps working.

### Easter egg (Martijn, 2026-12-11)

`pagina=99`, with any filter or sort, shows a page instead of products:

```
        (tent aan de plas)

  I got 99 problems, but a bug ain't one.

  Jij bent verder gekomen dan de kaart reikt.
  Codewoord: Luchtballon
```

The codeword nods to "99 Luftballons" by Nena. The team that finds the codeword first wins a big chocolate easter egg. The answer key lists it as "geen fout", with the codeword, so the jury can check a claim.

The fake server decides both cases, in line with server-side paging (Claude's calls, for Martijn to check):

- `pagina=99` returns an egg reply with the codeword instead of products; the browser renders the page above. A team that sees the codeword in the Network tab has requested page 99 and found it fairly.
- Any other page out of range returns a "not found" reply that the browser shows as "Deze pagina bestaat niet", never as the general failure notice.
- The codeword is lightly encoded in the source, so a text search through the JavaScript does not give it away.

### Blog

- `/blog` lists the posts; `/blog/blog-1` shows the one post (Martijn, 2026-12-11). Header and footer get a link "Blog".
- The post is a light advertising story: the items you must not forget when camping at the Oostveense plassen, each linking to its product in the shop (Martijn). It gives the site body and is a small red herring: it holds no finding. It makes no factual claims about the place that Martijn has not supplied. Martijn reads the text line by line.

### Contact

- `/contact` with naam, e-mailadres and bericht, all required. The e-mail check is as lenient as at delivery (see `docs/bekende-artefacten.md`).
- The form posts to `api/contact`; the server answers ok and stores nothing. The page then shows a thank-you message. A failed call shows the usual Dutch notice.
- Header and footer get a link "Contact".

### PO wishes and known artefacts

- `docs/po-wensen.md` gains a section "Producten zoeken en bladeren": elk product staat precies één keer in de lijst; sorteren op prijs gaat op het bedrag; filter en sortering blijven staan bij het bladeren; het aantal producten hoort bij het gekozen filter.
- `docs/bekende-artefacten.md`: "nieuw" and "populair" are labels set by the shop, not derived from dates or sales.
- The answer key gains the easter egg as "geen fout" with the codeword, and P1 and P2 with their build labels.

## Left to the builder

- The names, prices and details of the new products, within the current style.
- The exact P1 mechanism, provided it meets the behaviour above for every combination.
- Proof files: unit tests in `test/bugs/` for P1 to P4, e2e where the bug is visible in the UI.
- Dutch copy for everything new, flagged for Martijn's line-by-line read.
