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
