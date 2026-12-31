# Property Intelligence V3 — isolated prototype checkpoint

Owner approved a free, no-billing map alternative after Google Maps demo console led to a payment-verification screen. Owner confirmed the Noida OpenStreetMap view works and asked to start. This candidate does not deploy to the existing V2 public demo or private portal. No Google Cloud billing, token, client data, new account, or Supabase write.

## Review
- Build: `npm ci && npm run typecheck && npm run build -- --mode intelligence --outDir dist-intelligence`.
- This explicit mode is sample-only, separate browser storage key; V2 and portal modes retain existing data/feature boundaries. Load sample properties, Compare Now, Property Passport, Load illustrative Noida pins. Confirm each entrance pin explicitly, choose jurisdiction, then enter a common destination.
- Actual maps: MapLibre with OpenFreeMap on demand. Official documentation: https://openfreemap.org/quick_start/ ; https://openfreemap.org/tos/ . No billing/key; free provider has no SLA.
- Optional OpenStreetMap single-pin iframe fallback is only for explicitly opened prototype samples. https://wiki.openstreetmap.org/wiki/Export_tab ; https://operations.osmfoundation.org/policies/tiles/ . No bulk fetching or offline prefetch. Use approved tiles or hosted service review before public/commercial scale.
- Google Maps URL navigation is keyless, does not retrieve distances or traffic: https://developers.google.com/maps/documentation/urls/get-started . Map requests go only to allowed provider; never send personal/client information. No automatic GPS or tracking.
- Source links represent official portal navigation only: https://www.mohua.gov.in/documents/acts-and-policies/rera-YDM4EzMtQWa ; https://rera.telangana.gov.in/SearchRegistryInfo ; https://www.hmda.gov.in/DPMS/ ; https://portal.mcgm.gov.in/irj/portal/anonymous/MyBMC-Building-ID?guest_user=english . Other state/local entry points require independent jurisdiction confirmation. No inferred litigation, title, approval or legal clearance. RERA registration, exact phase and municipal approval ID are manually recorded, not verified automatically; evidence is ephemeral in this review and not part of saved property data.
- Live tile availability NOT VERIFIED: isolated cloud environment received HTTP 403 from https://tiles.openfreemap.org/styles/liberty . Browser tests simulate the map style and OSM iframe; this validates controls, not live base-map data. User-confirmed public OSM map link works on their device. Browser preview and actual live hosted tile verification remain release gates. No production deployment authorized by this isolated code checkpoint.

## Tests
`node --experimental-strip-types tests/property-intelligence.test.mjs`
`node --experimental-strip-types tests/property-intelligence-browser.test.mjs` with Playwright/Chromium installed. 16 unit assertions and 22 browser assertions passed against deliberately mocked provider responses at 390 and 1280 px. V3 map provider not requested until explicit action. No other external calls. No auth or deployment change.

## Follow-up identity safeguards
- If a buyer moves an existing pin, previously entered RERA/phase/municipal references and date are retained but marked for recheck. Confirming the new pin alone cannot clear that status; buyer explicitly marks recheck after confirming pin and entering all references. The app still does not independently verify any source. Illustrative pins now use fixed precision.
- Typecheck/build plus 16 logic and 30 simulated-provider browser checks passed. Includes eight added recheck/preservation assertions at 390/1280px.
- Actual ordinary Chromium provider probe (no mocked map responses, no paid calls): OpenFreeMap style returned net::ERR_EMPTY_RESPONSE; both OpenStreetMap iframe requests also returned net::ERR_EMPTY_RESPONSE. Primary UI now correctly reports partially/unavailable map tiles even after style load instead of claiming map ready. No actual live tile rendering verified. Keep external map links and manual references usable, no production or private V2 deployment change.
