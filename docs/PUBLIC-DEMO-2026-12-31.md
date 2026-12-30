# Safe client demo checkpoint — 31 December 2026

Parent combined staging source: 07669d897a9b2b09707c9df8caa4c2396f68c8ec. No production changes.
The new compile-time `demo` mode preserves the existing calculations, private origin's storage key and application behavior outside demo mode. In demo mode add/compare/edit samples, priority controls, EMI, download/print report and sample JSON backup/import all run locally. It starts empty; load two explicitly fictitious examples on demand. Uses the independent localStorage key `agyan360_property_calculator_client_demo_v1`, never reads the existing production key, disables external images and analysis, and prevents network access with a restrictive meta CSP. The disclosure warns not to enter/import real property records. No Supabase key, provider URL or live analysis bundle is required; links to land-record portals are manual only. Existing live site and saved properties stay on the original origin.

Build: `npm run build -- --mode demo --base /agyan360.com/demos/property-comparison/`.
Run QA against dist: `CHROMIUM_EXECUTABLE=/path/to/chromium node tests/public-demo-browser.test.mjs` (Playwright).
Actual Chromium 390x844 and 1440x900 fixture run: 42/42 checks passed (21 each), including separate storage, unchanged ₹21,696 and ₹1,000 EMI, invalid tenure, priority updates, screenshot and print report with demo marking, local backup duplicate rejection, CSP direct-fetch refusal, no horizontal overflow, zero external network requests or page errors. Typecheck/lint/build and backup 14/14 passed. Browser pop-up report checked, not an actual downloaded PDF from a user's print dialog.

This builds the public-safe client demo; live verification will be recorded separately. The online n8n gateway remains inactive pending isolated provider and durable guard tests. No production merge.
