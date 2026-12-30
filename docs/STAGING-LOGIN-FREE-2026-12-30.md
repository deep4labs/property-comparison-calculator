# Property Calculator — login-free staging checkpoint (2026-12-30)

Decision: preserve the login-free calculator, EMI, local property comparison and browser data. Online analysis is optional and must not expose a private n8n webhook credential or pretend a public Supabase anon key authenticates an individual. Existing deployed frontend and provider are untouched. No paid calls, production cutover, duplicate workflows or user data transfer.

## Verified in isolated cloud checkout

- Starting GitHub revision e48c41db69e7ee320e3907b4729975c2f646a262. Existing EMI regression branch is separate; no merge or overwrite of it.
- Existing storage key `agyan360_properties_v1` preserved. Explicit local JSON export, preview, cancel, confirm, dedupe, conflict handling, capacity and storage failure are implemented. This solves a prerequisite for safe origin transfer, not a migration of actual browser data.
- Node synthetic backup tests 14/14. TypeScript and ESLint passed. Pages-base build using `.invalid` synthetic configuration passed (1,580 modules). No Pages deployment.
- Actual Chromium mobile 390x844 and desktop 1440x900: 18/18 each (36 total). Download, source/new-origin isolation, cancel, import confirmation, reload, replay, private-field reject, malformed data, conflicts, stale snapshot, storage failure and responsive controls verified; each run blocked six external requests before network. Only fixture properties; zero external network calls.
- Existing handoff contract tests reproduced 17/17 offline with no external calls or database writes. This is NOT a hosted n8n execution or proof of the current workflow export.

## Hosted gateway hold

Existing app sends the public Supabase anon key. Source has `verify_jwt=false`, 30-day cache and best-effort per-instance IP limit; the user-supplied outside handoff describes an existing unpublished n8n workflow rejecting missing/bad sign-in, not proven signed-in analysis. No existing gateway was modified, activated or duplicated. The outside migration ZIP and exact current hosted workflow export have not been supplied or independently verified in this checkpoint.

- Keep local navigation and calculations login-free, including when remote service fails. Keep all saved records, notes, private addresses, images and financial details local; validate and minimize explicit analysis fields before any remote call. Current saved-property mapper can fall back to address, and existing cache has public read policy; audit and fix in isolated staging before cutover.
- Do not route browser directly to n8n or reuse the existing Edge function as both bridge and upstream. Preserve existing gateway while designing a separate server-authenticated internal route. For optional anonymous access, require durable server-side rate ceilings, global provider budget, server-only auth, request fingerprint/idempotency with concurrency-safe storage, bounded retry for known transient errors only, and fail closed on unverified identity or response. If these protections cannot be verified, keep online analysis gated or disabled rather than exposing it. The existing calculation engine does not depend on n8n.
- Reconcile existing workflow by verified ID, retrieve its actual inactive export safely, validate contract and execute isolated valid/missing/invalid auth and replay tests before linking anything. No secrets or private account IDs in this public repository. Only synthetic inputs and no paid provider calls. Verify browser fallback and distinct public-safe demo before release; preserve old Render origin for actual users to export locally.

## Resume

Use this branch head from GitHub, not a rebuild. Run `node --test tests/property-backup.test.mjs`, `node tests/property-analysis-contract.test.mjs`, `npm run typecheck`, `npm run lint`, and build with safe synthetic public config. Use a real Chromium plus Playwright and `CHROMIUM_EXECUTABLE` for both viewport checks; `TEST_VIEWPORT=desktop` selects desktop. Next gate: obtain exact existing workflow export, then reconcile protected gateway, durable idempotency and rate limits against isolated target. CI checks, remote branch commit and local code are not production readiness. Do not activate or merge until user and verification gates permit.
