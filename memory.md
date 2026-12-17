# Project memory

## Product intent & audience

- अGyan360 Property Comparison Calculator (Vite + React + Tailwind + Supabase edge function): compare up to 3 Indian real estate properties with automated financial calculations, side-by-side comparison, branded PDF reports, and AI-powered property research.
- Audience: property buyers on low-end Android phones; mobile-first, no login required. Data persists in browser local storage only.

## Brand personality & voice

- Premium modern real-estate dashboard; professional, trustworthy, data-driven — not a generic SaaS template.
- Voice is factual and cautious: calculations/EMI/rental/AI figures always labeled as estimates; never framed as legal verification. If live web research is unavailable, the UI must disclose non-verification; never fabricate registry/RERA status.

## Visual design & UX direction

- Palette: Deep Navy #14284B, Gold #B88635, white base with subtle grey sections.
- Clean professional typography; lucide-react icons; touch-friendly controls; light animations only (low-end device perf).
- Key screens: home (hero, Add Property, Compare Now, EMI calculator, reset with confirmation, share), add/edit form, comparison dashboard, property detail, print-based PDF report view.
- Comparison table highlights best value per row; per-priority weights (0–3) drive match score with "Best match" banner.
- Form UX: chip-based facility selection, image URLs with previews (not uploads), red inline validation.
- AI Analyzer UI: loading states, error states, retry button, honest "service not configured" message when key missing; static locality-knowledge fallback. Hindi default responses with English support.
- PDF report: Agyan360 branding, comparison table, calculation summaries, disclaimers; browser print/save-as-PDF; shareable via share sheet/clipboard.

## Decisions, constraints & rationale

- AI provider: Google Gemini (official Google Gen AI API) replaced OpenAI entirely. All AI calls run server-side in `supabase/functions/analyze-property/index.ts`; key read from server env `GEMINI_API_KEY` (never in frontend). Model `gemini-2.0-flash`, overridable via `GEMINI_MODEL`; JSON response mode; key sent via `x-goog-api-key` header. All OpenAI references removed.
- Preserved AI analysis features: locality demographics, merits/demerits, registry & RERA risk, builder background, legal/project risk, infrastructure & connectivity, A-vs-B comparison, Hindi-default reports, caching, retry.
- Area normalization (sq.ft./sq.yd./sq.m.) enables fair price-per-unit comparison.
- Finance engine: price per unit area, total acquisition cost (registration %, stamp duty %, brokerage, other), down payment, loan, EMI, total interest/repayment, rental yield; principal-vs-interest chart in EMI calculator.
- PDF via browser print engine — no PDF libraries or paid APIs.
- Fonts loaded in HTML head to keep build warning-free.
- Max 3 properties enforced; edit/delete per property; reset clears comparison.
- Scoped types/calc/storage in `src/` modules, imported via `@/` alias.

## Open questions & assumptions

- **`GEMINI_API_KEY` not yet configured** in edge-function secrets — live Gemini end-to-end path untested; analyzer currently shows honest "not configured" message with static fallback. User must add the key, then run a real analysis (e.g., Greater Noida property) to verify.
- Image upload via URLs only — real file uploads may be wanted later (needs different storage).
- Live UI not manually tested on a real mobile device yet.
- Priority weight scheme (0–3) and "Best match" scoring formula are inferred — may need tuning.
- Taxes/AI insights shown as estimates; no real-time rates or verification sources (intentional per legal-caution requirement).
- Global instructions live in `.bolt/prompt` and are not duplicated here.