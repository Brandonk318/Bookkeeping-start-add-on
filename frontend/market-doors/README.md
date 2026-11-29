# Market doors + switcher pages — Route 1 & §5.2 build

Built 2026-11-19 under the owner-stamped marketing routes playbook
(`~/workspace/buildout/marketing-routes-2026-11-19/PLAYBOOK-OVERSEAS-AND-DOMESTIC-ROUTES.md`).
Static, crawlable HTML doors: search engines get the market signals on
the page itself (hreflang, local tax vocabulary), because there is no
manual country dial in Search Console anymore.

## Market queue (owner order — do not reorder without a stamp)

| # | Face | Slug | Magnet | Status |
|---|------|------|--------|--------|
| 0 (default) | United States (en-US) | `/en-us/` | `door-en-us` | Built |
| 1 | United Kingdom (en-GB) | `/en-gb/` | `door-en-gb` | Built — VAT/MTD content, UK English |
| 2 | Canada (en-CA) | `/en-ca/` | `door-en-ca` | Built — GST/HST wording |
| 2 | Canada — Québec (fr-CA) | `/fr-ca/` | `door-fr-ca` | Built — full French face, TPS/TVQ |
| 3 | Ireland (en-IE) | `/en-ie/` | `door-en-ie` | Built — VAT wording |
| 4 | Australia (en-AU) | `/en-au/` | `door-en-au` | Built — GST/BAS, job-costing wedge forward |
| 5 | New Zealand (en-NZ) | `/en-nz/` | `door-en-nz` | Built — GST, job-costing wedge forward |

Plus the selector at `/markets/` ("Where are you located?"), the
sitemap at `/sitemap.xml` (xhtml hreflang alternates on every door),
and two switcher-intent product pages (playbook §5.2):

| Page | Slug | Magnet |
|------|------|--------|
| QuickBooks alternative | `/quickbooks-alternative/` | `switcher-quickbooks` |
| Xero alternative | `/xero-alternative/` | `switcher-xero` |

## Rules baked in

- **Market-face law:** every door names the face it wears and why
  (face note under the headline), the switcher is real crawlable
  `<a>` links (never a JS-only dropdown, no forced IP redirects), and
  en-US is the default + hreflang `x-default`. The app itself keeps its
  own resolver (stored choice > detected > US default) untouched.
- **Magnets carry no prices.** Doors show "Coming soon / Sign up now
  for pre-launch" only. Prices live on the switcher pages, because the
  standalone prices are set (owner, 2026-11-19): Light $18.99/mo,
  Medium $39.99/mo, Heavy $99/mo (up to 3 shops, +$21 per extra shop/mo). (Momo add-on prices —
  $10/$20 — are a different surface and appear nowhere here.)
- **Honesty:** the UK door states plainly that we are NOT yet on
  HMRC's recognised-software list. Competitor prices are dated on the
  page (QuickBooks US list checked Nov 2026; Xero verified Nov 2026,
  post the 1 Nov 2026 rise).

## Build & test

```bash
cd frontend
node scripts/build-market-doors.mjs    # doors + selector + sitemap + doors.css
node scripts/build-switcher-pages.mjs  # the two switcher pages
node --test scripts/test-market-doors.mjs
```

Sources: `market-doors/content.mjs` (faces), `market-doors/switchers.mjs`
(switcher pages), `market-doors/doors.css`. Generated output lands in
`frontend/public/` and is copied verbatim by the CRA build. Canonical /
hreflang base is `BASE_URL` in `scripts/build-market-doors.mjs`
(currently `https://mindateasesolutions.com`) — one-line change if the
doors deploy on their own domain.

## Signup wiring — the ONE list

Every gate posts `{name, email, magnet, source}` to the endpoint in
its `<meta name="mae-signup-endpoint">` (default `/api/signup`) — the
house pre-launch store at
`~/workspace/buildout/lead-magnets/bookkeeping-prelaunch/`
(`data/signups.sqlite`). There is no second list.

Deployment handoff (when the doors go live on the bookkeeping domain):
serve the store behind the same domain with `/api/` routed to it
(reverse proxy), OR repoint the meta endpoint at the store's origin.
The test suite proves the wire end-to-end against the real store code
(temp DB): one signup per door/switcher/partner magnet, read back over
HTTP — see the E2E test in `scripts/test-market-doors.mjs`.

## State

STAGING ONLY — generated into the working tree, not deployed, not
linked from the live app, nothing pushed. The French face is a careful
draft in Canadian French; it should pass the same flagged-term review
as the rest of the 90-language set before it is treated as final.
