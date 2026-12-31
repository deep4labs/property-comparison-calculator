# Public sample demo release — 31 December 2026

Owner explicitly approved publishing only the isolated sample demo to the existing agency GitHub Pages at 09:40 IST. The exact agency main commit `9dd277cd98653ff84d1404ebda3f662583c6a889` fast-forwarded from `c37e33591a5df6d82dd25faca7c2cf489efadd7c`; precisely four new files under `demos/property-comparison/`, no navigation or enquiry-form changes.

Live URL: https://deep4labs.github.io/agyan360.com/demos/property-comparison/

Live readback HTTP 200, and all four published bytes matched the previously tested build exactly (index.html, favicon.svg, assets/index-BPi-5vCc.js, assets/index-BToegWNT.css); agency homepage also returned HTTP 200. The demo uses fictional sample properties, separate browser storage, CSP connect-src 'none', no real property records or external calls. 42 actual build browser checks, 10 standalone HTML checks and 26 isolated database gateway tests were verified at preceding `c0325bf5413451a540713014901143db78fee080`. The real app, n8n workflow and data remain unchanged; actual hosted gateway integration is still pending. No paid call or production cutover.

Walkthrough: Load sample properties → Compare Now. This is a direct-share demo link, not a menu redesign. Roll back only the four new demo files if necessary; do not reset or overwrite agency main.
