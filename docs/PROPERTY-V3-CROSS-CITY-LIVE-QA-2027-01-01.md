# Property Intelligence V3 — cross-city live provider QA, 1 January 2027

Base: `5582645de8d35f390f927db1dd42579a392f2628` on existing staging/property-intelligence-v3-20261231. Production and existing V2 unchanged. No credentials, paid API, GPS, customer data, or RERA data used.

## Actual provider test
Single manual HTTPS POST to the existing approved `https://overpass.private.coffee/api/interpreter`, with two illustrative public-area coordinates (Mumbai 19.07600,72.87770 and Bengaluru 12.97160,77.59460), 1.5 km radius, existing four selectors, 15 second Overpass and 23 second client limit. HTTP 200, 103 elements, no provider remark, OSM data timestamp 2027-01-01T06:37:58Z. All 103 accepted by the existing parser; incidental contact fields excluded. This request did not have a browser Origin header, so browser CORS is not verified. Do not infer provider SLA or nationwide completeness from two probes. Data is community-contributed and distances are straight-line to mapped features, not travel distance, facility quality or verified official status.

| Illustrative area | School mapped example | Hospital mapped example | Market mapped example | Metro mapped example |
|---|---|---|---|---|
| Mumbai | Orchids The International School, Kurla ~920m | New Noor Hospital ~40m | AARADHANA SUPER MARKET ~560m | no mapped match within query radius |
| Bengaluru | St. Joseph's Indian High School ~170m | Vydehi Superspeciality Hospital ~390m | Rainbow General Store ~520m | Dr. B. R. Ambedkar Station, Vidhana Soudha ~860m |

IDs respectively node/7896696885, way/353181448, node/14207023204; way/38773287, way/38750705, node/12118054084, node/6400857556. Source © OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright. These are illustrative data, not identified buyer properties or verified recommendations.

Local checkout's existing nearby-infrastructure suite returned 15 assertions PASS and TypeScript typecheck exit 0. No source implementation was edited. No bundled cross-city dataset or hosted release. Existing dated Noida sample remains exact-pin only.

## Remaining gates
Actual consented browser query from private V3 UI, CORS/retrieval and pin-change invalidation, explicit safe error handling (no fallback fabricated distances), mobile browser verification, more geographic coverage only at bounded fair usage. Keep no paid/public production release, no RERA record import without permissions, no claims about actual rental demand/legal title from map data. Do not make repetitive probes. Continue same staging branch.

## Same-day hosted browser gate — PASS
A follow-up single Origin-header diagnostic from the exact private V3 origin returned HTTP 200, Access-Control-Allow-Origin: *, 103 elements, no remark. This was separated from the initial provider probe. Actual owner-private V3 https://property-intelligence-v3-private-qa-20261231.top-news-9622.chatgpt.site/ opened successfully. Used Compare Now, manually entered the same two illustrative coordinates, confirmed both pins, checked explicit provider consent and clicked Compare nearby mapped facilities once. Visible live (not cached) provider result rendered at 2027-01-01 06:41 UTC, OSM timestamp 2027-01-01T06:40:01.000Z. Browser showed both property-specific lists, ODbL attribution and explicit no-mapped-match disclaimer for Mumbai metro. Mumbai school 920m, hospital 40m, market 550m; Bengaluru school 170m, hospital 390m, market 510m, metro 860m. This confirms actual cross-origin click-to-result for these two cities on the existing hosted version, not general nationwide completeness. No change to site, production, sample property store, provider credentials, RERA, legal or rental data. Private browser page retained for owner review. Remaining: mobile device live-flow sign-off, further carefully bounded regions as needed, and separate authorized market/legal data sources. No new automatic or paid requests.
