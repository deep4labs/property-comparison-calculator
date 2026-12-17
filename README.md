# Agyan 360 — Property Comparison Calculator

A mobile-friendly React + TypeScript + Vite app for comparing property options, reviewing property details, estimating EMI, and using locality/property analysis features.

## Repository contents

The current GitHub snapshot includes the app source and configuration files. Some files were originally committed at the repository root rather than the standard Vite `src/` and `supabase/` directories; the original Bolt ZIP and the fixed-source ZIP preserve the intended full project layout.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Vite prints a local URL (usually `http://localhost:5173`). Open it in your browser.

## Verify / build

```bash
npm run typecheck
npm run lint
npm run build
npm run preview
```

The production build is written to `dist/`.

## Project stack

- React 18 + TypeScript
- Vite
- Tailwind CSS
- Supabase client / Edge Function for property analysis
- Local calculation and report utilities

## Supabase (optional analysis backend)

The frontend may use Supabase for analysis/cache features. Configure the project URL and anon key through the app's expected environment variables before using backend-powered analysis. Never commit service-role keys or private secrets.

Edge Function source and SQL migration are included in the fixed-source archive. Review the function and migration in Supabase before deploying them to a live project.

## Archive snapshots

The two supplied source archives are:
- `Property_Comparison_Calculator_Fixed_Source.zip` — updated/fixed source snapshot (recommended)
- `project-bolt-sb1-s8rfzbxw.zip` — original Bolt export, retained for comparison/rollback

Archive binaries are not yet attached as downloadable files in this GitHub repository. They are available as the original conversation uploads; do not treat the repository as containing the ZIPs until they appear under `archives/`.

## Notes

- Do not enter real client/customer personal data into an unconfigured demo.
- Property scores and locality insights are estimates, not legal, financial, title, RERA, or investment advice. Independently verify project details, approvals, ownership, and locality facts.
